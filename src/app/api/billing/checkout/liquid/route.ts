import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { getPlan, isPlanCode } from "@/lib/plans/catalog";
import type { PlanCode } from "@/lib/plans/limits";
import { getStripe } from "@/server/billing/stripe";
import { syncStripeSubscription } from "@/server/billing/subscriptions";

const schema = z.object({
  paymentMethodId: z.string().min(4).max(200),
  planCode: z.string().refine(isPlanCode, "Plano inválido"),
  cycle: z.enum(["monthly", "annual"]).default("monthly"),
});

function statusFromStripe(status: string): "ACTIVE" | "TRIALING" | "PAST_DUE" | "CANCELED" {
  if (status === "trialing") return "TRIALING";
  if (status === "past_due" || status === "unpaid") return "PAST_DUE";
  if (status === "canceled" || status === "incomplete_expired") return "CANCELED";
  return "ACTIVE";
}

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "BILLING_MANAGE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  if (!getServerEnv().STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: "Stripe não configurado" }, { status: 503 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

  try {
    const stripe = getStripe();
    const plan = getPlan(parsed.data.planCode)! as ReturnType<typeof getPlan> & { code: PlanCode };
    const amount = parsed.data.cycle === "annual" ? plan.yearlyPriceCents : plan.priceCents;
    const interval = parsed.data.cycle === "annual" ? "year" : "month";

    const current = await prismaSubscription(tenant.organizationId);
    let customerId = current?.externalCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: tenant.userEmail,
        metadata: { organizationId: tenant.organizationId, userId: tenant.userId },
      });
      customerId = customer.id;
    }

    const paymentMethod = await stripe.paymentMethods.retrieve(parsed.data.paymentMethodId);
    if (paymentMethod.customer && paymentMethod.customer !== customerId) {
      throw new Error("Método de pagamento inválido para esta organização");
    }
    if (!paymentMethod.customer) {
      await stripe.paymentMethods.attach(paymentMethod.id, { customer: customerId });
    }

    const product = await stripe.products.create({
      name: `AI Traffic Manager — ${plan.name}`,
      description: plan.description,
    });

    const subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [
        {
          quantity: 1,
          price_data: {
            currency: "brl",
            unit_amount: amount,
            recurring: { interval },
            product: product.id,
          },
        },
      ],
      default_payment_method: paymentMethod.id,
      payment_behavior: "default_incomplete",
      payment_settings: { save_default_payment_method: "on_subscription" },
      metadata: {
        organizationId: tenant.organizationId,
        userId: tenant.userId,
        planCode: plan.code,
      },
      expand: ["latest_invoice.payment_intent"],
    });

    const invoice = (subscription as unknown as { latest_invoice?: { payment_intent?: { status?: string; client_secret?: string } | string } }).latest_invoice;
    const paymentIntent = invoice && typeof invoice.payment_intent === "object" ? invoice.payment_intent : null;

    if (paymentIntent?.status === "requires_action" && paymentIntent.client_secret) {
      return NextResponse.json({ requiresAction: true, clientSecret: paymentIntent.client_secret });
    }

    await syncStripeSubscription({
      organizationId: tenant.organizationId,
      planCode: plan.code,
      status: statusFromStripe(subscription.status),
      customerId,
      subscriptionId: subscription.id,
      currentPeriodEnd: new Date(
        ((subscription as unknown as { current_period_end?: number }).current_period_end ??
          (subscription as unknown as { items?: { data?: Array<{ current_period_end?: number }> } }).items?.data?.[0]?.current_period_end ??
          Math.floor(Date.now() / 1000) + (interval === "year" ? 365 : 30) * 86400) * 1000,
      ),
      eventId: `liquid:${subscription.id}:${Date.now()}`,
    });

    return NextResponse.json({ ok: true, subscriptionId: subscription.id });
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : "Não foi possível concluir o pagamento." },
      { status: 400 },
    );
  }
}

async function prismaSubscription(organizationId: string) {
  const { prisma } = await import("@/server/db/prisma");
  return prisma.subscription.findUnique({
    where: { organizationId },
    select: { externalCustomerId: true },
  });
}

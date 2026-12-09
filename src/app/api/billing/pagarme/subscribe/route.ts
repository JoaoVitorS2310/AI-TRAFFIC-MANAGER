import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { getPlan, isPlanCode } from "@/lib/plans/catalog";
import { pagarme, pagarmeConfigured } from "@/server/billing/pagarme";
import { prisma } from "@/server/db/prisma";
import { syncStripeSubscription } from "@/server/billing/subscriptions";

const schema = z.object({
  token: z.string().min(4).max(200),
  planCode: z.string().refine(isPlanCode, "Plano inválido"),
  cycle: z.enum(["monthly", "annual"]).default("monthly"),
  holderName: z.string().trim().min(2).max(64).optional(),
});

function statusFromPagarme(status: string) {
  if (status === "canceled") return "CANCELED" as const;
  if (status === "pending" || status === "inactive") return "PAST_DUE" as const;
  return "ACTIVE" as const;
}

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "BILLING_MANAGE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  if (!pagarmeConfigured()) return NextResponse.json({ error: "Pagar.me não configurado" }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

  try {
    const plan = getPlan(parsed.data.planCode)!;
    const amount = parsed.data.cycle === "annual" ? plan.yearlyPriceCents : plan.priceCents;
    const interval = parsed.data.cycle === "annual" ? "year" : "month";

    const local = await prisma.subscription.findUnique({
      where: { organizationId: tenant.organizationId },
      select: { externalCustomerId: true },
    });

    let customerId = local?.externalCustomerId;
    if (!customerId) {
      const customer = await pagarme.createCustomer({
        name: (parsed.data.holderName ?? tenant.userEmail.split("@")[0]).slice(0, 64),
        email: tenant.userEmail.slice(0, 64),
        code: `org_${tenant.organizationId}`.slice(0, 52),
      });
      customerId = customer.id;
    }

    const remotePlan = await pagarme.createPlan({
      name: `ATM ${plan.name} ${parsed.data.cycle === "annual" ? "anual" : "mensal"}`.slice(0, 64),
      description: plan.description,
      amount,
      interval,
    });

    const subscription = await pagarme.createSubscription({
      planId: remotePlan.id,
      customerId,
      cardToken: parsed.data.token,
      holderName: parsed.data.holderName ?? tenant.userEmail.split("@")[0],
      metadata: {
        organizationId: tenant.organizationId,
        userId: tenant.userId,
        planCode: plan.code,
      },
    });

    await syncStripeSubscription({
      organizationId: tenant.organizationId,
      planCode: plan.code,
      status: statusFromPagarme(subscription.status),
      customerId,
      subscriptionId: subscription.id,
      currentPeriodEnd: subscription.current_cycle?.end_at
        ? new Date(subscription.current_cycle.end_at)
        : subscription.next_billing_at
          ? new Date(subscription.next_billing_at)
          : null,
      eventId: `pagarme:${subscription.id}:${Date.now()}`,
    });

    return NextResponse.json({ ok: true, subscriptionId: subscription.id, status: subscription.status });
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : "Não foi possível concluir a assinatura." },
      { status: 400 },
    );
  }
}

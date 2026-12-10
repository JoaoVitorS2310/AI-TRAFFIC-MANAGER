import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { getPlan, isPlanCode } from "@/lib/plans/catalog";
import { asaas, asaasConfigured, type AsaasHolder } from "@/server/billing/asaas";
import { prisma } from "@/server/db/prisma";
import { syncStripeSubscription } from "@/server/billing/subscriptions";

const schema = z.object({
  planCode: z.string().refine(isPlanCode, "Plano inválido"),
  cycle: z.enum(["monthly", "annual"]).default("monthly"),
  autoRenew: z.boolean().default(true),
  number: z.preprocess((v) => (typeof v === "string" ? v.replace(/\D/g, "") : v), z.string().min(13).max(19)),
  holderName: z.string().trim().min(2).max(64),
  expiryMonth: z.string().regex(/^\d{2}$/),
  expiryYear: z.string().regex(/^\d{4}$/),
  cvc: z.string().regex(/^\d{3,4}$/),
  holder: z.object({
    cpfCnpj: z.preprocess((v) => (typeof v === "string" ? v.replace(/\D/g, "") : v), z.string().min(11).max(14)),
    postalCode: z.preprocess((v) => (typeof v === "string" ? v.replace(/\D/g, "") : v), z.string().length(8)),
    addressNumber: z.string().trim().min(1).max(20),
    phone: z.string().trim().min(8).max(20),
  }),
});

function statusFromAsaas(status?: string) {
  if (status === "EXPIRED" || status === "INACTIVE") return "PAST_DUE" as const;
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

  if (!asaasConfigured()) return NextResponse.json({ error: "Asaas não configurado" }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Revise os dados do cartão e do titular." }, { status: 400 });

  const remoteIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1";

  try {
    const plan = getPlan(parsed.data.planCode)!;
    // Anual = 12 parcelas mensais do total com desconto ÷ 12, com fidelidade de 12 meses.
    const annual = parsed.data.cycle === "annual";
    const value = annual
      ? Math.round(plan.yearlyPriceCents / 12) / 100
      : plan.priceCents / 100;
    const cycle = "MONTHLY" as const;
    const commitmentEnd = annual ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) : null;
    const holder: AsaasHolder = {
      name: parsed.data.holderName,
      email: tenant.userEmail,
      cpfCnpj: parsed.data.holder.cpfCnpj,
      postalCode: parsed.data.holder.postalCode,
      addressNumber: parsed.data.holder.addressNumber,
      phone: parsed.data.holder.phone,
    };

    const local = await prisma.subscription.findUnique({
      where: { organizationId: tenant.organizationId },
      select: { externalCustomerId: true },
    });
    let customerId = local?.externalCustomerId;
    if (customerId && !(await asaas.findCustomer(customerId))) {
      // ID legado de outro gateway (ex.: Stripe) não é válido no Asaas.
      customerId = null;
    }
    if (!customerId) {
      customerId = (await asaas.findCustomerByCpf(holder.cpfCnpj)) ?? null;
    }
    if (!customerId) {
      const customer = await asaas.createCustomer({ name: holder.name, email: holder.email, cpfCnpj: holder.cpfCnpj });
      customerId = customer.id;
    }

    const token = await asaas.tokenizeCard({
      customer: customerId,
      creditCard: {
        holderName: parsed.data.holderName,
        number: parsed.data.number,
        expiryMonth: parsed.data.expiryMonth,
        expiryYear: parsed.data.expiryYear,
        ccv: parsed.data.cvc,
      },
      creditCardHolderInfo: holder,
      remoteIp,
    });

    const externalReference = `${tenant.organizationId}|${plan.code}|${parsed.data.cycle}|${Date.now()}`;
    const subscription = await asaas.createSubscription({
      customer: customerId,
      value,
      nextDueDate: new Date().toISOString().slice(0, 10),
      cycle,
      creditCardToken: token.creditCardToken,
      externalReference,
      description: `AI Traffic Manager — ${plan.name}${annual ? " (12 parcelas mensais)" : ""}`,
      remoteIp,
    });

    await syncStripeSubscription({
      organizationId: tenant.organizationId,
      planCode: plan.code,
      status: statusFromAsaas(subscription.status),
      customerId,
      subscriptionId: subscription.id,
      currentPeriodEnd: subscription.nextDueDate ? new Date(subscription.nextDueDate) : null,
      billingCycle: annual ? "ANNUAL" : "MONTHLY",
      autoRenew: parsed.data.autoRenew,
      commitmentEnd,
      eventId: `asaas:${subscription.id}:${Date.now()}`,
    });

    return NextResponse.json({ ok: true, subscriptionId: subscription.id, status: subscription.status ?? "ACTIVE" });
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : "Não foi possível concluir a assinatura." },
      { status: 400 },
    );
  }
}

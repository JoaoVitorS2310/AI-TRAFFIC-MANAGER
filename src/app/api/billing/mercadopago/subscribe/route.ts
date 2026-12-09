import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { getPlan, isPlanCode } from "@/lib/plans/catalog";
import { mercadopago, mpConfigured } from "@/server/billing/mercadopago";
import { prisma } from "@/server/db/prisma";
import { syncStripeSubscription } from "@/server/billing/subscriptions";

const schema = z.object({
  token: z.string().min(4).max(200),
  planCode: z.string().refine(isPlanCode, "Plano inválido"),
  cycle: z.enum(["monthly", "annual"]).default("monthly"),
});

function statusFromMp(status: string) {
  if (status === "cancelled" || status === "expired") return "CANCELED" as const;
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

  if (!mpConfigured()) return NextResponse.json({ error: "Mercado Pago não configurado" }, { status: 503 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

  try {
    const plan = getPlan(parsed.data.planCode)!;
    const amount = parsed.data.cycle === "annual" ? plan.yearlyPriceCents : plan.priceCents;
    const reference = `${tenant.organizationId}|${plan.code}|${parsed.data.cycle}|${Date.now()}`;

    const subscription = await mercadopago.createSubscription({
      reason: `AI Traffic Manager — ${plan.name} ${parsed.data.cycle === "annual" ? "anual" : "mensal"}`,
      externalReference: reference,
      payerEmail: tenant.userEmail,
      cardTokenId: parsed.data.token,
      amountCents: amount,
      frequency: parsed.data.cycle === "annual" ? 12 : 1,
    });

    await syncStripeSubscription({
      organizationId: tenant.organizationId,
      planCode: plan.code,
      status: statusFromMp(subscription.status),
      subscriptionId: subscription.id,
      currentPeriodEnd: subscription.next_payment_date ? new Date(subscription.next_payment_date) : null,
      eventId: `mp:${subscription.id}:${Date.now()}`,
    });

    return NextResponse.json({ ok: true, subscriptionId: subscription.id, status: subscription.status });
  } catch (cause) {
    return NextResponse.json(
      { error: cause instanceof Error ? cause.message : "Não foi possível concluir a assinatura." },
      { status: 400 },
    );
  }
}

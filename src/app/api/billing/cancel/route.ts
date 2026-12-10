import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { getServerEnv } from "@/lib/env";
import { prisma } from "@/server/db/prisma";

const schema = z.object({
  reason: z.string().trim().min(1).max(120),
  note: z.string().trim().max(500).nullable().optional(),
});

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "BILLING_MANAGE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Informe o motivo do cancelamento" }, { status: 400 });

  const current = await prisma.subscription.findUnique({ where: { organizationId: tenant.organizationId } });
  if (current?.billingCycle === "ANNUAL" && current.commitmentEnd && current.commitmentEnd.getTime() > Date.now()) {
    const date = current.commitmentEnd.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
    return NextResponse.json(
      { error: `O plano anual é pago em 12 parcelas mensais e só pode ser cancelado após os 12 meses (${date}).` },
      { status: 400 },
    );
  }
  const env = getServerEnv();
  if (env.PAYMENT_PROVIDER === "asaas" && current?.externalSubscriptionId) {
    try {
      const { asaas, asaasConfigured } = await import("@/server/billing/asaas");
      if (asaasConfigured()) await asaas.cancelSubscription(current.externalSubscriptionId);
    } catch (cause) {
      return NextResponse.json({ error: cause instanceof Error ? cause.message : "Não foi possível cancelar no gateway." }, { status: 400 });
    }
  }
  if (env.PAYMENT_PROVIDER === "mercadopago" && current?.externalSubscriptionId) {
    try {
      const { mercadopago, mpConfigured } = await import("@/server/billing/mercadopago");
      if (mpConfigured()) await mercadopago.cancelSubscription(current.externalSubscriptionId);
    } catch (cause) {
      return NextResponse.json({ error: cause instanceof Error ? cause.message : "Não foi possível cancelar no gateway." }, { status: 400 });
    }
  }
  if (env.PAYMENT_PROVIDER === "pagarme" && current?.externalSubscriptionId) {
    try {
      const { pagarme, pagarmeConfigured } = await import("@/server/billing/pagarme");
      if (pagarmeConfigured()) await pagarme.cancelSubscription(current.externalSubscriptionId);
    } catch (cause) {
      return NextResponse.json({ error: cause instanceof Error ? cause.message : "Não foi possível cancelar no gateway." }, { status: 400 });
    }
  }
  const currentPeriodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await prisma.$transaction([
    prisma.subscription.upsert({
      where: { organizationId: tenant.organizationId },
      create: {
        organizationId: tenant.organizationId,
        planCode: "BASIC",
        status: "CANCELED",
        currentPeriodEnd,
      },
      update: { status: "CANCELED", currentPeriodEnd, billingCycle: "MONTHLY", commitmentEnd: null },
    }),
    prisma.auditLog.create({
      data: {
        organizationId: tenant.organizationId,
        actorUserId: tenant.userId,
        action: "SUBSCRIPTION_CANCELED",
        entityType: "Subscription",
        entityId: current?.id ?? tenant.organizationId,
        beforeJson: { status: current?.status ?? null, planCode: current?.planCode ?? null },
        afterJson: { status: "CANCELED", reason: parsed.data.reason, note: parsed.data.note ?? null, currentPeriodEnd },
        success: true,
      },
    }),
  ]);

  return NextResponse.json({ ok: true, currentPeriodEnd: currentPeriodEnd.toISOString() });
}

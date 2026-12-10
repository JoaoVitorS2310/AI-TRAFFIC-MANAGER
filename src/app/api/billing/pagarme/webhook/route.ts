import { NextResponse } from "next/server";
import { isPlanCode } from "@/lib/plans/catalog";
import { pagarme, pagarmeConfigured, verifyPagarmeWebhook } from "@/server/billing/pagarme";
import { prisma } from "@/server/db/prisma";
import { syncStripeSubscription } from "@/server/billing/subscriptions";
import { apiError } from "@/server/api-errors";

type Payload = {
  event?: string;
  type?: string;
  data?: Record<string, unknown> | null;
};

function text(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function subscriptionIdOf(data: Record<string, unknown>) {
  return (
    text(data.id) ??
    text(data.subscription_id) ??
    text((data.subscription as Record<string, unknown> | undefined)?.id) ??
    text((data.invoice as Record<string, unknown> | undefined)?.subscription_id)
  );
}

export async function POST(request: Request) {
  if (!pagarmeConfigured()) return NextResponse.json({ error: "Pagar.me não configurado" }, { status: 503 });

  const raw = await request.text();
  if (!verifyPagarmeWebhook(request, raw)) {
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
  }

  const payload = (() => {
    try {
      return raw ? (JSON.parse(raw) as Payload) : null;
    } catch {
      return null;
    }
  })();
  if (!payload?.data) return NextResponse.json({ ignored: true });

  const event = payload.event ?? payload.type ?? "";
  const id = subscriptionIdOf(payload.data);
  if (!id) return NextResponse.json({ ignored: true });

  try {
    // Busca o estado real na API antes de alterar qualquer coisa no banco.
    const remote = await pagarme.getSubscription(id);
    const organizationId = text(remote.metadata?.organizationId);
    const planCode = text(remote.metadata?.planCode);
    if (!organizationId || !planCode || !isPlanCode(planCode)) return NextResponse.json({ ignored: true });

    const canceled = event.includes("canceled") || remote.status === "canceled";
    const failed = event.includes("payment_failed") || remote.status === "inactive";

    await syncStripeSubscription({
      organizationId,
      planCode,
      status: canceled ? "CANCELED" : failed ? "PAST_DUE" : "ACTIVE",
      customerId: remote.customer?.id ?? null,
      subscriptionId: remote.id,
      currentPeriodEnd: remote.current_cycle?.end_at
        ? new Date(remote.current_cycle.end_at)
        : remote.next_billing_at
          ? new Date(remote.next_billing_at)
          : null,
      eventId: `pagarme:webhook:${event}:${id}:${text(payload.data.id) ?? Date.now()}`,
    });

    // Auditoria legível para depuração sem expor dados sensíveis.
    await prisma.auditLog.create({
      data: {
        organizationId,
        actorUserId: null,
        action: "PAGARME_WEBHOOK",
        entityType: "Subscription",
        entityId: id,
        afterJson: { event, status: remote.status },
        success: true,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (cause) {
    return apiError(cause, "Falha ao processar o webhook", "PAGARME_WEBHOOK_FAILED", 400);
  }
}

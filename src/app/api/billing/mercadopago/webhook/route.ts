import { NextResponse } from "next/server";
import { isPlanCode } from "@/lib/plans/catalog";
import { mercadopago, mpConfigured, verifyMercadoPagoWebhook } from "@/server/billing/mercadopago";
import { prisma } from "@/server/db/prisma";
import { syncStripeSubscription } from "@/server/billing/subscriptions";
import { apiError } from "@/server/api-errors";

type Payload = { type?: string; action?: string; data?: { id?: string } };

function statusFromMp(status: string) {
  if (status === "cancelled" || status === "expired") return "CANCELED" as const;
  if (status === "pending" || status === "inactive") return "PAST_DUE" as const;
  return "ACTIVE" as const;
}

export async function POST(request: Request) {
  if (!mpConfigured()) return NextResponse.json({ error: "Mercado Pago não configurado" }, { status: 503 });

  const raw = await request.text();
  const payload = (() => {
    try {
      return raw ? (JSON.parse(raw) as Payload) : null;
    } catch {
      return null;
    }
  })();

  const id =
    new URL(request.url).searchParams.get("data.id") ??
    new URL(request.url).searchParams.get("data[id]") ??
    payload?.data?.id;
  if (!id) return NextResponse.json({ ignored: true });

  // O manifesto assinado usa o id da notificação; validar antes de qualquer efeito.
  if (!verifyMercadoPagoWebhook(request, id)) {
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 401 });
  }

  try {
    // Confere o estado real na API antes de alterar o banco.
    const remote = await mercadopago.getSubscription(id);
    const parts = (remote.external_reference ?? "").split("|");
    const [organizationId, planCode] = parts;
    if (!organizationId || !planCode || !isPlanCode(planCode)) return NextResponse.json({ ignored: true });

    await syncStripeSubscription({
      organizationId,
      planCode,
      status: statusFromMp(remote.status),
      subscriptionId: remote.id,
      currentPeriodEnd: remote.next_payment_date ? new Date(remote.next_payment_date) : null,
      eventId: `mp:webhook:${payload?.type ?? "subscription"}:${id}`,
    });

    await prisma.auditLog.create({
      data: {
        organizationId,
        actorUserId: null,
        action: "MERCADOPAGO_WEBHOOK",
        entityType: "Subscription",
        entityId: id,
        afterJson: { event: payload?.type ?? "subscription", status: remote.status },
        success: true,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (cause) {
    return apiError(cause, "Falha ao processar o webhook", "MP_WEBHOOK_FAILED", 400);
  }
}

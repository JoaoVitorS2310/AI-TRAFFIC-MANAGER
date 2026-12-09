import { NextResponse } from "next/server";
import { isPlanCode } from "@/lib/plans/catalog";
import { mercadopago, mpConfigured } from "@/server/billing/mercadopago";
import { prisma } from "@/server/db/prisma";
import { syncStripeSubscription } from "@/server/billing/subscriptions";

type Payload = { type?: string; action?: string; data?: { id?: string } };

function statusFromMp(status: string) {
  if (status === "cancelled" || status === "expired") return "CANCELED" as const;
  if (status === "pending" || status === "inactive") return "PAST_DUE" as const;
  return "ACTIVE" as const;
}

export async function POST(request: Request) {
  if (!mpConfigured()) return NextResponse.json({ error: "Mercado Pago não configurado" }, { status: 503 });

  const payload = (await request.json().catch(() => null)) as Payload | null;
  const id = payload?.data?.id;
  if (!id) return NextResponse.json({ ignored: true });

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
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Falha no webhook" }, { status: 400 });
  }
}

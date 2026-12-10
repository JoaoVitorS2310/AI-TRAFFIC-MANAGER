import { NextResponse } from "next/server";
import { isPlanCode } from "@/lib/plans/catalog";
import { asaas, asaasConfigured } from "@/server/billing/asaas";
import { prisma } from "@/server/db/prisma";
import { syncStripeSubscription } from "@/server/billing/subscriptions";

type Payload = {
  event?: string;
  subscription?: { id?: string } | string | null;
  payment?: { subscription?: string | null } | null;
};

function subscriptionIdOf(payload: Payload) {
  if (typeof payload.subscription === "string") return payload.subscription;
  if (payload.subscription?.id) return payload.subscription.id;
  return payload.payment?.subscription ?? null;
}

function statusFromAsaas(event?: string, status?: string) {
  if (event?.includes("CANCELED") || status === "EXPIRED" || status === "INACTIVE") return "CANCELED" as const;
  if (event?.includes("OVERDUE") || event?.includes("FAILED")) return "PAST_DUE" as const;
  return "ACTIVE" as const;
}

export async function POST(request: Request) {
  if (!asaasConfigured()) return NextResponse.json({ error: "Asaas não configurado" }, { status: 503 });

  const payload = (await request.json().catch(() => null)) as Payload | null;
  const id = payload ? subscriptionIdOf(payload) : null;
  if (!id) return NextResponse.json({ ignored: true });

  try {
    // Confere o estado real na API antes de alterar o banco.
    const remote = await asaas.getSubscription(id);
    const parts = (remote.externalReference ?? "").split("|");
    const [organizationId, planCode] = parts;
    if (!organizationId || !planCode || !isPlanCode(planCode)) return NextResponse.json({ ignored: true });

    await syncStripeSubscription({
      organizationId,
      planCode,
      status: statusFromAsaas(payload?.event, remote.status),
      subscriptionId: remote.id,
      currentPeriodEnd: remote.nextDueDate ? new Date(remote.nextDueDate) : null,
      eventId: `asaas:webhook:${payload?.event ?? "subscription"}:${id}`,
    });

    await prisma.auditLog.create({
      data: {
        organizationId,
        actorUserId: null,
        action: "ASAAS_WEBHOOK",
        entityType: "Subscription",
        entityId: id,
        afterJson: { event: payload?.event ?? "subscription", status: remote.status ?? null },
        success: true,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Falha no webhook" }, { status: 400 });
  }
}

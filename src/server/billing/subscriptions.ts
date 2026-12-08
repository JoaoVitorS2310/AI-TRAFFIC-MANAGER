import { prisma } from "@/server/db/prisma";
import { isPlanCode } from "@/lib/plans/catalog";
import { getPlanLimits } from "@/lib/plans/limits";

export async function getOrCreateSubscription(organizationId: string) {
  const existing = await prisma.subscription.findUnique({ where: { organizationId } });
  if (existing) return existing;
  return prisma.subscription.create({
    data: { organizationId, planCode: "BASIC", status: "ACTIVE" },
  });
}

export async function subscriptionView(organizationId: string) {
  const subscription = await getOrCreateSubscription(organizationId);
  return {
    planCode: subscription.planCode,
    status: subscription.status,
    currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
    limits: getPlanLimits(subscription.planCode),
  };
}

export async function changePlan(
  organizationId: string,
  planCode: string,
  actorUserId: string,
) {
  if (!isPlanCode(planCode)) return { error: "Plano inválido" } as const;

  const current = await getOrCreateSubscription(organizationId);
  if (current.planCode === planCode) return { error: null, unchanged: true } as const;

  const updated = await prisma.$transaction([
    prisma.subscription.update({
      where: { organizationId },
      data: { planCode, status: "ACTIVE" },
    }),
    prisma.auditLog.create({
      data: {
        organizationId,
        actorUserId,
        action: "PLAN_CHANGED",
        entityType: "Subscription",
        entityId: current.id,
        beforeJson: { planCode: current.planCode },
        afterJson: { planCode },
        success: true,
      },
    }),
  ]);

  return { error: null, unchanged: false, subscription: updated[0] } as const;
}

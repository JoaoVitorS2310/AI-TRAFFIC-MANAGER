import { prisma } from "@/server/db/prisma";
import { getPlanLimits } from "@/lib/plans/limits";
import { effectivePlanCode } from "@/server/billing/subscriptions";

export const AI_USAGE_ACTIONS = ["AI_INSIGHT", "AI_CHAT_MESSAGE"] as const;
export const OPTIMIZATION_USAGE_ACTION = "OPTIMIZATION_APPLIED";

function monthStart() {
  const date = new Date();
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

async function monthlyCount(organizationId: string, actions: string[]) {
  return prisma.auditLog.count({
    where: { organizationId, action: { in: actions }, createdAt: { gte: monthStart() } },
  });
}

/** Cotas mensais por organização, derivadas do plano salvo (não do cliente). */
export async function checkAiQuota(organizationId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    select: { planCode: true, status: true, currentPeriodEnd: true },
  });
  const limit = getPlanLimits(effectivePlanCode(subscription)).maxAiRequestsPerMonth;
  if (limit === null) return { allowed: true, used: 0, limit: null };
  const used = await monthlyCount(organizationId, [...AI_USAGE_ACTIONS]);
  return { allowed: used < limit, used, limit };
}

export async function checkOptimizationQuota(organizationId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    select: { planCode: true, status: true, currentPeriodEnd: true },
  });
  const limit = getPlanLimits(effectivePlanCode(subscription)).maxOptimizationExecutionsPerMonth;
  if (limit === null) return { allowed: true, used: 0, limit: null };
  const used = await monthlyCount(organizationId, [OPTIMIZATION_USAGE_ACTION]);
  return { allowed: used < limit, used, limit };
}

export async function recordUsage(params: {
  organizationId: string;
  actorUserId: string | null;
  action: string;
  entityId: string;
  success?: boolean;
}) {
  await prisma.auditLog.create({
    data: {
      organizationId: params.organizationId,
      actorUserId: params.actorUserId,
      action: params.action,
      entityType: "Usage",
      entityId: params.entityId,
      success: params.success ?? true,
    },
  });
}

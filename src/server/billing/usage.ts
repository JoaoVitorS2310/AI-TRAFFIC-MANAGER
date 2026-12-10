import { prisma } from "@/server/db/prisma";
import { getPlanLimits } from "@/lib/plans/limits";
import { consumeUsage, effectivePlanCode } from "@/server/billing/subscriptions";

export const AI_USAGE_ACTIONS = ["AI_INSIGHT", "AI_CHAT_MESSAGE"] as const;
export const OPTIMIZATION_USAGE_ACTION = "OPTIMIZATION_APPLIED";
const AI_USAGE_COUNTER = "AI_REQUEST";

/**
 * Cotas mensais por organização. O consumo é atômico no UsageCounter, então duas
 * requisições simultâneas não conseguem estourar o limite. O AuditLog continua
 * sendo apenas registro de auditoria, não fonte de verdade da cota.
 */
export async function checkAiQuota(organizationId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    select: { planCode: true, status: true, currentPeriodEnd: true },
  });
  const limit = getPlanLimits(effectivePlanCode(subscription)).maxAiRequestsPerMonth;
  if (limit === null) return { allowed: true, used: 0, limit: null };
  return consumeUsage(organizationId, AI_USAGE_COUNTER, limit);
}

export async function checkOptimizationQuota(organizationId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    select: { planCode: true, status: true, currentPeriodEnd: true },
  });
  const limit = getPlanLimits(effectivePlanCode(subscription)).maxOptimizationExecutionsPerMonth;
  if (limit === null) return { allowed: true, used: 0, limit: null };
  return consumeUsage(organizationId, OPTIMIZATION_USAGE_ACTION, limit);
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

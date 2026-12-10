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
    commitmentEnd: subscription.commitmentEnd?.toISOString() ?? null,
    billingCycle: subscription.billingCycle,
    autoRenew: subscription.autoRenew,
    limits: getPlanLimits(effectivePlanCode(subscription)),
  };
}

/** Plano efetivo: pagamento em dia mantém o plano; atrasado perde o acesso; cancelado mantém até o fim do prazo. */
export function effectivePlanCode(subscription?: {
  planCode?: string | null;
  status?: string | null;
  currentPeriodEnd?: Date | null;
} | null) {
  if (!subscription) return "BASIC";
  if (subscription.status === "ACTIVE" || subscription.status === "TRIALING") {
    return subscription.planCode ?? "BASIC";
  }
  if (
    subscription.status === "CANCELED" &&
    subscription.currentPeriodEnd &&
    subscription.currentPeriodEnd.getTime() > Date.now()
  ) {
    return subscription.planCode ?? "BASIC";
  }
  return "BASIC";
}

export type StripeSubscriptionState = {
  organizationId: string;
  planCode: string;
  status: "ACTIVE" | "TRIALING" | "PAST_DUE" | "CANCELED";
  customerId?: string | null;
  subscriptionId?: string | null;
  currentPeriodEnd?: Date | null;
  billingCycle?: "MONTHLY" | "ANNUAL" | null;
  autoRenew?: boolean | null;
  commitmentEnd?: Date | null;
  eventId: string;
};

/** Atualiza a assinatura a partir de um evento verificado do Stripe, com auditoria e deduplicação. */
export async function syncStripeSubscription(state: StripeSubscriptionState) {
  if (!isPlanCode(state.planCode)) return { error: "Plano inválido no evento do Stripe" } as const;

  const seen = await prisma.auditLog.findFirst({
    where: { action: "STRIPE_WEBHOOK", entityId: state.eventId },
    select: { id: true },
  });
  if (seen) return { duplicate: true } as const;

  const current = await getOrCreateSubscription(state.organizationId);
  const updated = await prisma.subscription.update({
    where: { organizationId: state.organizationId },
    data: {
      planCode: state.planCode,
      status: state.status,
      ...(state.customerId ? { externalCustomerId: state.customerId } : {}),
      ...(state.subscriptionId ? { externalSubscriptionId: state.subscriptionId } : {}),
      ...(state.currentPeriodEnd ? { currentPeriodEnd: state.currentPeriodEnd } : {}),
      ...(state.billingCycle ? { billingCycle: state.billingCycle } : {}),
      ...(state.autoRenew !== undefined && state.autoRenew !== null ? { autoRenew: state.autoRenew } : {}),
      ...(state.commitmentEnd ? { commitmentEnd: state.commitmentEnd } : {}),
    },
  });

  await prisma.auditLog.create({
    data: {
      organizationId: state.organizationId,
      actorUserId: null,
      action: "STRIPE_WEBHOOK",
      entityType: "Subscription",
      entityId: state.eventId,
      beforeJson: { planCode: current.planCode, status: current.status },
      afterJson: {
        planCode: state.planCode,
        status: state.status,
        externalSubscriptionId: updated.externalSubscriptionId,
      },
      success: true,
    },
  });

  return { duplicate: false, subscription: updated } as const;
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

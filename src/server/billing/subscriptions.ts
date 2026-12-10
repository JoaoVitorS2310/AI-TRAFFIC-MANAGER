import { Prisma } from "@/generated/prisma/client";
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

/**
 * Atualiza a assinatura a partir de um evento verificado do Stripe.
 * Deduplicação atômica: `ProcessedWebhookEvent` é gravado na MESMA transação do
 * efeito e da auditoria — um P2002 na chave (provider, eventId) significa que o
 * evento já foi aplicado e nada é refeito.
 */
export async function syncStripeSubscription(state: StripeSubscriptionState) {
  const planCode = state.planCode;
  if (!isPlanCode(planCode)) return { error: "Plano inválido no evento do Stripe" } as const;

  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.processedWebhookEvent.create({
        data: { provider: "stripe", eventId: state.eventId },
      });

      const current =
        (await tx.subscription.findUnique({ where: { organizationId: state.organizationId } })) ??
        (await tx.subscription.create({
          data: { organizationId: state.organizationId, planCode: "BASIC", status: "ACTIVE" },
        }));

      const updated = await tx.subscription.update({
        where: { organizationId: state.organizationId },
        data: {
          planCode,
          status: state.status,
          ...(state.customerId ? { externalCustomerId: state.customerId } : {}),
          ...(state.subscriptionId ? { externalSubscriptionId: state.subscriptionId } : {}),
          ...(state.currentPeriodEnd ? { currentPeriodEnd: state.currentPeriodEnd } : {}),
          ...(state.billingCycle ? { billingCycle: state.billingCycle } : {}),
          ...(state.autoRenew !== undefined && state.autoRenew !== null ? { autoRenew: state.autoRenew } : {}),
          ...(state.commitmentEnd ? { commitmentEnd: state.commitmentEnd } : {}),
        },
      });

      await tx.auditLog.create({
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
    });
    return result;
  } catch (cause) {
    if (cause instanceof Prisma.PrismaClientKnownRequestError && cause.code === "P2002") {
      return { duplicate: true } as const;
    }
    throw cause;
  }
}

/**
 * Consome uma unidade de cota no mês corrente com incremento atômico.
 * `limit` ilimitado deve ser representado por um número alto, não por 0.
 */
export async function consumeUsage(organizationId: string, action: string, limit: number) {
  if (limit <= 0) return { allowed: false, used: 0, limit } as const;

  const now = new Date();
  const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const where = { organizationId, action, periodStart };

  return prisma.$transaction(async (tx) => {
    try {
      await tx.usageCounter.create({ data: { ...where, count: 1 } });
      return { allowed: true, used: 1, limit } as const;
    } catch (cause) {
      if (!(cause instanceof Prisma.PrismaClientKnownRequestError && cause.code === "P2002")) throw cause;
    }

    const claimed = await tx.usageCounter.updateMany({
      where: { ...where, count: { lt: limit } },
      data: { count: { increment: 1 } },
    });
    const row = await tx.usageCounter.findUnique({
      where: { organizationId_action_periodStart: where },
      select: { count: true },
    });
    const used = row?.count ?? limit;
    return { allowed: claimed.count === 1, used, limit } as const;
  });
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

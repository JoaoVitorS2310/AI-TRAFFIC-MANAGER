import { prisma } from "@/server/db/prisma";
import { getServerEnv } from "@/lib/env";
import { getPlanLimits, validateBudgetChange, type PlanLimits } from "@/lib/plans/limits";
import { effectivePlanCode } from "@/server/billing/subscriptions";
import type {
  OptimizationAction,
  OptimizationTargetType,
  ProposalStatus,
} from "@/generated/prisma/enums";
import type { InsightDraft } from "@/server/ai/insights-engine";
import { decryptToken } from "@/server/integrations/meta/crypto";
import { graphPost } from "@/server/integrations/meta/client";

export type ProposalFailure = { error: string };

async function planLimits(organizationId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    select: { planCode: true, status: true, currentPeriodEnd: true },
  });
  return getPlanLimits(effectivePlanCode(subscription));
}

export function canDecide(status: string) {
  return status === "PENDING";
}
export function canApply(status: string) {
  return status === "APPROVED";
}
export function canRollback(status: string) {
  return status === "APPLIED";
}

type ResolvedTarget = {
  targetType: OptimizationTargetType;
  targetMetaId: string;
  currentValueJson: Record<string, string | number | null>;
  demo: boolean;
};

async function resolveTarget(organizationId: string, insight: InsightDraft): Promise<ResolvedTarget | null> {
  if (insight.campaignId) {
    const campaign = await prisma.campaign.findFirst({
      where: { id: insight.campaignId, organizationId },
      select: { metaCampaignId: true, dailyBudgetCents: true, status: true },
    });
    if (campaign) {
      return {
        targetType: "CAMPAIGN",
        targetMetaId: campaign.metaCampaignId,
        currentValueJson: {
          dailyBudgetCents: campaign.dailyBudgetCents,
          status: campaign.status,
        },
        demo: false,
      };
    }
  }

  if (insight.adId) {
    const ad = await prisma.ad.findFirst({
      where: { id: insight.adId, organizationId },
      select: { metaAdId: true, status: true },
    });
    if (ad) {
      return {
        targetType: "AD",
        targetMetaId: ad.metaAdId,
        currentValueJson: { status: ad.status },
        demo: false,
      };
    }
  }

  // Insight gerado sobre dados de demonstração: vira recomendação explícita, nunca execução.
  const demoName = insight.evidence.campaignName ?? insight.evidence.bestAd ?? insight.evidence.location;
  if (demoName) {
    return {
      targetType: "CAMPAIGN",
      targetMetaId: `demo:${String(demoName)}`,
      currentValueJson: insight.evidence,
      demo: true,
    };
  }

  return null;
}

function actionForInsight(insight: InsightDraft): {
  action: OptimizationAction;
  executable: boolean;
} {
  switch (insight.type) {
    case "BUDGET_OPPORTUNITY":
      return { action: "SET_BUDGET", executable: true };
    case "HIGH_CPL":
      return { action: "SET_BUDGET", executable: true };
    case "CREATIVE_FATIGUE":
      return { action: "PAUSE_AD", executable: true };
    case "LOW_CTR":
      return { action: "TEST_CREATIVE", executable: false };
    case "GEO_MISMATCH":
      return { action: "UPDATE_TARGETING", executable: false };
    default:
      return { action: "TEST_CREATIVE", executable: false };
  }
}

type ProposedValues = {
  currentValueJson: Record<string, string | number | null>;
  proposedValueJson: Record<string, string | number | boolean | null>;
  limitsCheckJson: Record<string, string | number | boolean | null>;
};

function proposedValues(
  insight: InsightDraft,
  action: OptimizationAction,
  current: Record<string, string | number | null>,
  limits: PlanLimits,
): ProposedValues | null {
  if (action === "SET_BUDGET") {
    const currentBudget = Number(current.dailyBudgetCents ?? 0);
    if (currentBudget <= 0) return null;
    const factor = insight.type === "HIGH_CPL" ? 0.8 : 1.15;
    let proposed = Math.round(currentBudget * factor);
    let clamped = false;

    if (Math.abs(proposed - currentBudget) / currentBudget > limits.maxBudgetChangePct / 100) {
      proposed = Math.round(currentBudget * (1 + (factor > 1 ? 1 : -1) * limits.maxBudgetChangePct / 100));
      clamped = true;
    }
    proposed = Math.min(proposed, limits.maxDailyBudgetCents);
    const check = validateBudgetChange(currentBudget, proposed, limits);
    if (!check.valid) return null;

    return {
      currentValueJson: { dailyBudgetCents: currentBudget },
      proposedValueJson: { dailyBudgetCents: proposed },
      limitsCheckJson: { valid: true, clamped, changePct: check.changePct ?? 0 },
    };
  }

  if (action === "PAUSE_AD") {
    return {
      currentValueJson: { status: current.status ?? "ACTIVE" },
      proposedValueJson: { status: "PAUSED" },
      limitsCheckJson: { valid: true, clamped: false },
    };
  }

  return {
    currentValueJson: current,
    proposedValueJson: { note: insight.recommendation },
    limitsCheckJson: { valid: true, executable: false },
  };
}

/** Converte insights em propostas PENDING. Nada é executado aqui. */
export async function generateProposalsFromInsights(
  organizationId: string,
  insightId?: string | null,
) {
  const limits = await planLimits(organizationId);
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const monthCount = await prisma.optimizationProposal.count({
    where: { organizationId, createdAt: { gte: monthStart } },
  });
  if (monthCount >= limits.maxProposalsPerMonth) {
    return { created: 0, reason: "Limite de propostas do plano atingido" };
  }

  const insights = await prisma.aIInsight.findMany({
    where: { organizationId, status: "OPEN", ...(insightId ? { id: insightId } : {}) },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const existing = await prisma.optimizationProposal.findMany({
    where: { organizationId, status: { in: ["PENDING", "APPROVED"] } },
    select: { actionType: true, targetMetaId: true },
  });
  const existingKeys = new Set(existing.map((item) => `${item.actionType}:${item.targetMetaId}`));

  let created = 0;
  for (const insight of insights) {
    if (created + monthCount >= limits.maxProposalsPerMonth) break;
    const draft: InsightDraft = {
      type: insight.type as InsightDraft["type"],
      severity: insight.severity as InsightDraft["severity"],
      title: insight.title,
      description: insight.description,
      recommendation:
        insight.recommendationJson && typeof insight.recommendationJson === "object"
          ? String((insight.recommendationJson as { text?: string }).text ?? "")
          : "",
      evidence: (insight.evidenceJson ?? {}) as Record<string, number | string>,
      campaignId: insight.campaignId ?? undefined,
      adId: undefined,
    };

    const { action, executable: baseExecutable } = actionForInsight(draft);
    const target = await resolveTarget(organizationId, draft);
    if (!target) continue;
    const executable = baseExecutable && !target.demo;

    const key = `${action}:${target.targetMetaId}`;
    if (existingKeys.has(key)) continue;
    let values = proposedValues(draft, action, target.currentValueJson, limits);
    if (!values) continue;
    if (target.demo) {
      values = {
        currentValueJson: target.currentValueJson,
        proposedValueJson: { note: draft.recommendation, demo: true },
        limitsCheckJson: { valid: true, executable: false, demo: true },
      };
    }

    await prisma.optimizationProposal.create({
      data: {
        organizationId,
        adAccountId: await findAdAccountId(organizationId, draft),
        insightId: insight.id,
        actionType: action,
        targetType: target.targetType,
        targetMetaId: target.targetMetaId,
        currentValueJson: values.currentValueJson,
        proposedValueJson: { ...values.proposedValueJson, executable },
        reason: `${target.demo ? "[DEMONSTRAÇÃO] " : ""}${draft.description}`,
        expectedImpact: draft.recommendation,
        status: "PENDING",
        limitsCheckJson: values.limitsCheckJson,
      },
    });
    existingKeys.add(key);
    created += 1;
  }

  return { created, reason: null };
}

async function findAdAccountId(organizationId: string, insight: InsightDraft) {
  if (insight.campaignId) {
    const campaign = await prisma.campaign.findFirst({
      where: { id: insight.campaignId, organizationId },
      select: { adAccountId: true },
    });
    if (campaign) return campaign.adAccountId;
  }
  const account = await prisma.adAccount.findFirst({
    where: { organizationId },
    select: { id: true },
  });
  // Propostas de demonstração não pertencem a uma conta real.
  return account?.id ?? null;
}

export async function decideProposal(
  organizationId: string,
  proposalId: string,
  userId: string,
  decision: "APPROVE" | "REJECT",
) {
  const proposal = await prisma.optimizationProposal.findFirst({
    where: { id: proposalId, organizationId },
  });
  if (!proposal) return { error: "Proposta não encontrada" } as const;
  if (!canDecide(proposal.status)) return { error: "Esta proposta já foi decidida" } as const;

  const status: ProposalStatus = decision === "APPROVE" ? "APPROVED" : "REJECTED";
  await prisma.$transaction([
    prisma.optimizationProposal.update({
      where: { id: proposal.id },
      data: { status, decidedAt: new Date(), decidedByUserId: userId },
    }),
    prisma.auditLog.create({
      data: {
        organizationId,
        actorUserId: userId,
        action: decision === "APPROVE" ? "PROPOSAL_APPROVED" : "PROPOSAL_REJECTED",
        entityType: "OptimizationProposal",
        entityId: proposal.id,
        afterJson: { status, actionType: proposal.actionType },
        success: true,
      },
    }),
  ]);

  return { error: null, status } as const;
}

async function activeConnection(organizationId: string) {
  return prisma.metaConnection.findFirst({
    where: { organizationId, status: "ACTIVE" },
    orderBy: { connectedAt: "desc" },
  });
}

export async function applyProposal(organizationId: string, proposalId: string, userId: string) {
  const proposal = await prisma.optimizationProposal.findFirst({
    where: { id: proposalId, organizationId },
  });
  if (!proposal) return { error: "Proposta não encontrada" } as const;
  if (!canApply(proposal.status)) return { error: "A proposta precisa ser aprovada antes da execução" } as const;

  if (getServerEnv().OPTIMIZATION_EXECUTION_ENABLED !== "true") {
    return { error: "Execução desabilitada. Habilite OPTIMIZATION_EXECUTION_ENABLED após aprovar ads_management na Meta." } as const;
  }

  const limits = await planLimits(organizationId);
  if (!limits.allowAutoExecution) {
    return { error: "Execução de otimizações disponível apenas no plano Premium" } as const;
  }

  const executable = (proposal.proposedValueJson as { executable?: boolean })?.executable !== false;
  if (!executable) {
    await prisma.optimizationProposal.update({
      where: { id: proposal.id },
      data: { status: "FAILED", failureReason: "Ação requer intervenção manual" },
    });
    return { error: "Esta recomendação exige alteração manual (criativo/segmentação)" } as const;
  }

  const connection = await activeConnection(organizationId);
  if (!connection || !connection.scopes.includes("ads_management")) {
    return { error: "Conexão Meta sem permissão ads_management" } as const;
  }

  const proposed = proposal.proposedValueJson as Record<string, string | number>;
  const current = (proposal.currentValueJson ?? {}) as Record<string, string | number | null>;
  let body: Record<string, string | number>;
  let rollback: Record<string, string | number | null>;

  if (proposal.actionType === "SET_BUDGET") {
    body = { daily_budget: String(proposed.dailyBudgetCents) };
    rollback = { daily_budget: current.dailyBudgetCents ?? null };
  } else if (proposal.actionType === "PAUSE_AD") {
    body = { status: "PAUSED" };
    rollback = { status: current.status ?? "ACTIVE" };
  } else if (proposal.actionType === "ACTIVATE_AD") {
    body = { status: "ACTIVE" };
    rollback = { status: current.status ?? "PAUSED" };
  } else {
    return { error: "Ação ainda não suportada pela execução automática" } as const;
  }

  try {
    const accessToken = decryptToken(connection.encryptedAccessToken);
    const response = await graphPost<{ id?: string; success?: boolean }>(
      `/${proposal.targetMetaId}`,
      accessToken,
      body,
    );

    await prisma.$transaction([
      prisma.optimizationProposal.update({
        where: { id: proposal.id },
        data: {
          status: "APPLIED",
          appliedAt: new Date(),
          appliedByUserId: userId,
          metaOperationId: response.id ?? null,
          rollbackJson: rollback,
        },
      }),
      prisma.auditLog.create({
        data: {
          organizationId,
          actorUserId: userId,
          action: "PROPOSAL_APPLIED",
          entityType: "OptimizationProposal",
          entityId: proposal.id,
          beforeJson: current,
          afterJson: proposed,
          success: true,
        },
      }),
    ]);
    return { error: null, status: "APPLIED" as const };
  } catch (error) {
    console.error("Falha ao aplicar otimização:", error);
    await prisma.$transaction([
      prisma.optimizationProposal.update({
        where: { id: proposal.id },
        data: { status: "FAILED", failureReason: "Falha ao chamar a Meta API" },
      }),
      prisma.auditLog.create({
        data: {
          organizationId,
          actorUserId: userId,
          action: "PROPOSAL_APPLY_FAILED",
          entityType: "OptimizationProposal",
          entityId: proposal.id,
          success: false,
          error: "Falha ao chamar a Meta API",
        },
      }),
    ]);
    return { error: "Não foi possível aplicar a alteração na Meta" } as const;
  }
}

export async function rollbackProposal(organizationId: string, proposalId: string, userId: string) {
  const proposal = await prisma.optimizationProposal.findFirst({
    where: { id: proposalId, organizationId },
  });
  if (!proposal) return { error: "Proposta não encontrada" } as const;
  if (!canRollback(proposal.status)) return { error: "Apenas alterações aplicadas podem ser desfeitas" } as const;
  if (!proposal.rollbackJson) return { error: "Não há dados de reversão para esta alteração" } as const;
  if (getServerEnv().OPTIMIZATION_EXECUTION_ENABLED !== "true") {
    return { error: "Execução desabilitada" } as const;
  }

  const connection = await activeConnection(organizationId);
  if (!connection) return { error: "Conexão Meta não encontrada" } as const;

  const rollback = proposal.rollbackJson as Record<string, string | number | null>;
  const body: Record<string, string | number> = {};
  if (rollback.daily_budget !== null && rollback.daily_budget !== undefined) {
    body.daily_budget = String(rollback.daily_budget);
  }
  if (typeof rollback.status === "string") body.status = rollback.status;
  if (Object.keys(body).length === 0) return { error: "Reversão não suportada para esta ação" } as const;

  try {
    const accessToken = decryptToken(connection.encryptedAccessToken);
    await graphPost(`/${proposal.targetMetaId}`, accessToken, body);
    await prisma.$transaction([
      prisma.optimizationProposal.update({
        where: { id: proposal.id },
        data: { status: "ROLLED_BACK" },
      }),
      prisma.auditLog.create({
        data: {
          organizationId,
          actorUserId: userId,
          action: "PROPOSAL_ROLLED_BACK",
          entityType: "OptimizationProposal",
          entityId: proposal.id,
          beforeJson: proposal.proposedValueJson as never,
          afterJson: rollback,
          success: true,
        },
      }),
    ]);
    return { error: null, status: "ROLLED_BACK" as const };
  } catch (error) {
    console.error("Falha ao desfazer otimização:", error);
    return { error: "Não foi possível desfazer a alteração na Meta" } as const;
  }
}

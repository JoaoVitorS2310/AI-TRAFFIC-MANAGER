export type PlanCode = "BASIC" | "PRO" | "PREMIUM";

export type PlanLimits = {
  maxAdAccounts: number;
  maxUsers: number;
  maxProposalsPerMonth: number;
  /** Execuções de otimização aprovadas por mês; null = sem limite. */
  maxOptimizationExecutionsPerMonth: number | null;
  /** Análises/insights e perguntas à IA por mês; null = sem limite. */
  maxAiRequestsPerMonth: number | null;
  maxBudgetChangePct: number;
  maxDailyBudgetCents: number;
  allowAutoExecution: boolean;
  /** Relatórios criados por mês; null = sem limite (recurso Premium). */
  maxReportsPerMonth: number | null;
  /** Dias de histórico de conversas; null = sem limite (recurso Premium). */
  chatHistoryRetentionDays: number | null;
  /** Detalhamento de público (gênero/interesses) disponível a partir do Pro. */
  showAudienceInsights: boolean;
};

export const PLAN_LIMITS: Record<PlanCode, PlanLimits> = {
  BASIC: {
    maxAdAccounts: 1,
    maxUsers: 1,
    maxProposalsPerMonth: 20,
    maxOptimizationExecutionsPerMonth: 1,
    maxAiRequestsPerMonth: 5,
    maxBudgetChangePct: 20,
    maxDailyBudgetCents: 100_000,
    allowAutoExecution: false,
    maxReportsPerMonth: 2,
    chatHistoryRetentionDays: 7,
    showAudienceInsights: false,
  },
  PRO: {
    maxAdAccounts: 5,
    maxUsers: 10,
    maxProposalsPerMonth: 200,
    maxOptimizationExecutionsPerMonth: 10,
    maxAiRequestsPerMonth: 30,
    maxBudgetChangePct: 35,
    maxDailyBudgetCents: 500_000,
    allowAutoExecution: false,
    maxReportsPerMonth: 10,
    chatHistoryRetentionDays: 30,
    showAudienceInsights: true,
  },
  PREMIUM: {
    maxAdAccounts: 20,
    maxUsers: 50,
    maxProposalsPerMonth: 1000,
    maxOptimizationExecutionsPerMonth: null,
    maxAiRequestsPerMonth: null,
    maxBudgetChangePct: 50,
    maxDailyBudgetCents: 2_000_000,
    allowAutoExecution: true,
    maxReportsPerMonth: null,
    chatHistoryRetentionDays: null,
    showAudienceInsights: true,
  },
};

export function getPlanLimits(planCode?: string | null): PlanLimits {
  if (planCode && planCode in PLAN_LIMITS) return PLAN_LIMITS[planCode as PlanCode];
  return PLAN_LIMITS.BASIC;
}

/** Nenhuma alteração de orçamento pode exceder o percentual ou o valor absoluto do plano. */
export function validateBudgetChange(currentCents: number, proposedCents: number, limits: PlanLimits) {
  if (currentCents <= 0 || proposedCents <= 0) {
    return { valid: false, reason: "Orçamento atual e proposto devem ser maiores que zero" };
  }
  if (proposedCents > limits.maxDailyBudgetCents) {
    return { valid: false, reason: `Limite do plano: R$ ${(limits.maxDailyBudgetCents / 100).toFixed(2)} por dia` };
  }
  const changePct = (Math.abs(proposedCents - currentCents) / currentCents) * 100;
  if (changePct > limits.maxBudgetChangePct) {
    return {
      valid: false,
      reason: `Limite do plano: alteração máxima de ${limits.maxBudgetChangePct}%`,
    };
  }
  return { valid: true, reason: null, changePct };
}

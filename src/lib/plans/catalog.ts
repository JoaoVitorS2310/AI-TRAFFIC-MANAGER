import { getPlanLimits, type PlanCode, type PlanLimits } from "./limits";

export type PlanDefinition = {
  code: PlanCode;
  name: string;
  description: string;
  /** Valores definidos pelo proprietário do produto, em centavos por mês. */
  priceCents: number;
  priceLabel: string;
  limits: PlanLimits;
};

export const PLANS: PlanDefinition[] = [
  {
    code: "BASIC",
    name: "Básico",
    description: "Para uma conta de anúncios e um pequeno time.",
    priceCents: 4999,
    priceLabel: "R$ 49,99/mês",
    limits: getPlanLimits("BASIC"),
  },
  {
    code: "PRO",
    name: "Profissional",
    description: "Para gestores com múltiplas contas e equipe maior.",
    priceCents: 7999,
    priceLabel: "R$ 79,99/mês",
    limits: getPlanLimits("PRO"),
  },
  {
    code: "PREMIUM",
    name: "Premium",
    description: "Para agências com muitas contas e operação ampliada.",
    priceCents: 13999,
    priceLabel: "R$ 139,99/mês",
    limits: getPlanLimits("PREMIUM"),
  },
];

export const PREMIUM_FEATURES = [
  {
    key: "AUTO_EXECUTION",
    label: "Execução de otimizações aprovadas",
    description: "Aplica no Meta as alterações que você aprovou, com configuração explícita e registro de auditoria.",
  },
  {
    key: "UNLIMITED_REPORTS",
    label: "Relatórios sem limite mensal",
    description: "Gere resumos semanais e mensais sem a cota aplicada aos planos menores.",
  },
  {
    key: "UNLIMITED_HISTORY",
    label: "Histórico de conversas ilimitado",
    description: "Consulte conversas antigas sem a janela de retenção dos planos menores.",
  },
] as const;

export function getPlan(code: string): PlanDefinition | undefined {
  return PLANS.find((plan) => plan.code === code);
}

export function isPlanCode(value: string): value is PlanCode {
  return PLANS.some((plan) => plan.code === value);
}

export function hasPremiumFeature(planCode: string | null | undefined): boolean {
  return planCode === "PREMIUM";
}

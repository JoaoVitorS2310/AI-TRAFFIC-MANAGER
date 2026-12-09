import { getPlanLimits, type PlanCode, type PlanLimits } from "./limits";

export type PlanDefinition = {
  code: PlanCode;
  name: string;
  description: string;
  /** Valores definidos pelo proprietário do produto, em centavos por mês. */
  priceCents: number;
  priceLabel: string;
  /** Desconto aplicado quando o cliente paga 12 meses de uma vez. */
  annualDiscountPercent: number;
  /** Total anual já com desconto, em centavos, cobrado uma única vez. */
  yearlyPriceCents: number;
  yearlyPriceLabel: string;
  limits: PlanLimits;
};

const money = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function yearly(monthlyCents: number, discountPercent: number) {
  return Math.round(monthlyCents * 12 * (1 - discountPercent / 100));
}

export const PLANS: PlanDefinition[] = [
  {
    code: "BASIC",
    name: "Básico",
    description: "Para uma conta de anúncios e um pequeno time.",
    priceCents: 4999,
    priceLabel: "R$ 49,99/mês",
    annualDiscountPercent: 10,
    yearlyPriceCents: yearly(4999, 10),
    yearlyPriceLabel: `${money(yearly(4999, 10))}/ano`,
    limits: getPlanLimits("BASIC"),
  },
  {
    code: "PRO",
    name: "Profissional",
    description: "Para gestores com múltiplas contas e equipe maior.",
    priceCents: 7999,
    priceLabel: "R$ 79,99/mês",
    annualDiscountPercent: 15,
    yearlyPriceCents: yearly(7999, 15),
    yearlyPriceLabel: `${money(yearly(7999, 15))}/ano`,
    limits: getPlanLimits("PRO"),
  },
  {
    code: "PREMIUM",
    name: "Premium",
    description: "Para agências com muitas contas e operação ampliada.",
    priceCents: 13999,
    priceLabel: "R$ 139,99/mês",
    annualDiscountPercent: 20,
    yearlyPriceCents: yearly(13999, 20),
    yearlyPriceLabel: `${money(yearly(13999, 20))}/ano`,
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

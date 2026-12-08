import { getPlanLimits, type PlanCode, type PlanLimits } from "./limits";

export type PlanDefinition = {
  code: PlanCode;
  name: string;
  description: string;
  /** Preço não foi definido pelo usuário: nunca inventar valor comercial. */
  priceCents: null;
  priceLabel: string;
  limits: PlanLimits;
};

export const PLANS: PlanDefinition[] = [
  {
    code: "BASIC",
    name: "Básico",
    description: "Para uma conta de anúncios e um pequeno time.",
    priceCents: null,
    priceLabel: "Preço a definir",
    limits: getPlanLimits("BASIC"),
  },
  {
    code: "PRO",
    name: "Profissional",
    description: "Para gestores com múltiplas contas e equipe maior.",
    priceCents: null,
    priceLabel: "Preço a definir",
    limits: getPlanLimits("PRO"),
  },
  {
    code: "PREMIUM",
    name: "Premium",
    description: "Para agências com muitas contas e operação ampliada.",
    priceCents: null,
    priceLabel: "Preço a definir",
    limits: getPlanLimits("PREMIUM"),
  },
];

export function isPlanCode(value: string): value is PlanCode {
  return PLANS.some((plan) => plan.code === value);
}

import { describe, expect, it } from "vitest";
import { PLAN_LIMITS, getPlanLimits, validateBudgetChange } from "@/lib/plans/limits";

describe("getPlanLimits - resolução do plano", () => {
  it("devolve exatamente os limites do plano informado", () => {
    expect(getPlanLimits("PRO")).toBe(PLAN_LIMITS.PRO);
    expect(getPlanLimits("PREMIUM")).toBe(PLAN_LIMITS.PREMIUM);
    expect(getPlanLimits("BASIC")).toBe(PLAN_LIMITS.BASIC);
  });

  it("usa BASIC como fallback para plano ausente, vazio ou desconhecido", () => {
    for (const value of [null, undefined, "", "ENTERPRISE", "basic", "PREMIUM "]) {
      expect(getPlanLimits(value), String(value)).toBe(PLAN_LIMITS.BASIC);
    }
  });
});

describe("validateBudgetChange - regras de orçamento", () => {
  const basic = getPlanLimits("BASIC");

  it("rejeita orçamento atual ou proposto não positivo", () => {
    const cases = [
      [0, 1_000],
      [1_000, 0],
      [-1, 1_000],
      [1_000, -1],
    ] as const;

    for (const [current, proposed] of cases) {
      const result = validateBudgetChange(current, proposed, basic);
      expect(result.valid, `${current} -> ${proposed}`).toBe(false);
      expect(result.reason).toContain("maiores que zero");
    }
  });

  it("aceita exatamente o limite percentual do plano", () => {
    const result = validateBudgetChange(10_000, 12_000, basic);
    expect(result.valid).toBe(true);
    expect(result.changePct).toBe(20);
  });

  it("rejeita um centavo acima do limite percentual", () => {
    const result = validateBudgetChange(10_000, 12_001, basic);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("20%");
  });

  it("aplica o mesmo limite percentual a reduções de orçamento", () => {
    expect(validateBudgetChange(10_000, 8_000, basic).valid).toBe(true);
    expect(validateBudgetChange(10_000, 7_999, basic).valid).toBe(false);
  });

  it("aceita exatamente o teto diário e rejeita um centavo acima", () => {
    const atCeiling = validateBudgetChange(
      basic.maxDailyBudgetCents,
      basic.maxDailyBudgetCents,
      basic,
    );
    expect(atCeiling.valid).toBe(true);
    expect(atCeiling.changePct).toBe(0);

    const aboveCeiling = validateBudgetChange(
      basic.maxDailyBudgetCents,
      basic.maxDailyBudgetCents + 1,
      basic,
    );
    expect(aboveCeiling.valid).toBe(false);
    expect(aboveCeiling.reason).toContain("por dia");
  });

  it("prioriza o limite absoluto quando percentual e absoluto são violados", () => {
    const result = validateBudgetChange(10_000, 101_000, basic);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("por dia");
  });

  it("respeita o limite percentual maior do PREMIUM", () => {
    const premium = getPlanLimits("PREMIUM");
    expect(validateBudgetChange(10_000, 15_000, premium).valid).toBe(true);
    expect(validateBudgetChange(10_000, 15_001, premium).valid).toBe(false);
  });

  it("com limite percentual zero só aceita orçamento inalterado", () => {
    const frozen = { ...basic, maxBudgetChangePct: 0 };
    expect(validateBudgetChange(10_000, 10_000, frozen).valid).toBe(true);
    expect(validateBudgetChange(10_000, 10_001, frozen).valid).toBe(false);
  });
});

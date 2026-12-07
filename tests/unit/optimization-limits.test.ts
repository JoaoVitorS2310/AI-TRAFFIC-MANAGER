import { describe, expect, it } from "vitest";
import { getPlanLimits, validateBudgetChange } from "@/lib/plans/limits";
import { canApply, canDecide, canRollback } from "@/server/optimizations/proposals";

describe("limites por plano", () => {
  it("usa BASIC como padrão seguro", () => {
    expect(getPlanLimits(null).maxBudgetChangePct).toBe(20);
    expect(getPlanLimits("PREMIUM").maxAdAccounts).toBe(20);
  });

  it("aceita alteração dentro dos limites", () => {
    const result = validateBudgetChange(10000, 11500, getPlanLimits("BASIC"));
    expect(result.valid).toBe(true);
    expect(result.changePct).toBe(15);
  });

  it("rejeita alteração acima do percentual do plano", () => {
    const result = validateBudgetChange(10000, 13000, getPlanLimits("BASIC"));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("20%");
  });

  it("rejeita valor absoluto acima do plano", () => {
    const result = validateBudgetChange(90_000, 101_000, getPlanLimits("BASIC"));
    expect(result.valid).toBe(false);
  });
});

describe("máquina de estados das propostas", () => {
  it("só permite decisão em PENDING, aplicação em APPROVED e rollback em APPLIED", () => {
    expect(canDecide("PENDING")).toBe(true);
    expect(canDecide("APPROVED")).toBe(false);
    expect(canApply("APPROVED")).toBe(true);
    expect(canApply("PENDING")).toBe(false);
    expect(canRollback("APPLIED")).toBe(true);
    expect(canRollback("ROLLED_BACK")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import {
  PLANS,
  getPlan,
  hasPremiumFeature,
  isPlanCode,
} from "@/lib/plans/catalog";

const money = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

describe("catálogo de planos - consultas", () => {
  it("encontra cada plano pelo código e devolve undefined para desconhecido", () => {
    for (const plan of PLANS) {
      expect(getPlan(plan.code)).toBe(plan);
    }
    for (const value of ["ENTERPRISE", "basic", "Premium", ""]) {
      expect(getPlan(value), value).toBeUndefined();
    }
  });

  it("reconhece somente códigos exatos", () => {
    expect(["BASIC", "PRO", "PREMIUM"].every(isPlanCode)).toBe(true);
    for (const value of ["basic", "Premium", "ENTERPRISE", "", " PREMIUM"]) {
      expect(isPlanCode(value), value).toBe(false);
    }
  });

  it("concede recursos premium apenas ao PREMIUM", () => {
    expect(hasPremiumFeature("PREMIUM")).toBe(true);
    for (const value of ["BASIC", "PRO", "premium", "", null, undefined]) {
      expect(hasPremiumFeature(value), String(value)).toBe(false);
    }
  });
});

describe("catálogo de planos - preços", () => {
  it("mantém yearlyPriceCents consistente com mensalidade e desconto", () => {
    for (const plan of PLANS) {
      const expected = Math.round(
        plan.priceCents * 12 * (1 - plan.annualDiscountPercent / 100),
      );
      expect(plan.yearlyPriceCents, plan.code).toBe(expected);
      expect(plan.yearlyPriceCents, plan.code).toBeLessThan(plan.priceCents * 12);
    }
  });

  it("deriva os rótulos mensal e anual dos valores em centavos", () => {
    for (const plan of PLANS) {
      expect(plan.priceLabel, plan.code).toBe(`${money(plan.priceCents)}/mês`);
      expect(plan.yearlyPriceLabel, plan.code).toBe(`${money(plan.yearlyPriceCents)}/ano`);
    }
  });

  it("aplica descontos anuais crescentes e dentro da faixa válida", () => {
    expect(PLANS.map((plan) => plan.annualDiscountPercent)).toEqual([10, 15, 20]);
    for (const plan of PLANS) {
      expect(plan.annualDiscountPercent).toBeGreaterThan(0);
      expect(plan.annualDiscountPercent).toBeLessThan(100);
    }
  });
});

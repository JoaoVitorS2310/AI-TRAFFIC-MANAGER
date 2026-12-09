import { describe, expect, it } from "vitest";
import { PLANS, PREMIUM_FEATURES, isPlanCode } from "@/lib/plans/catalog";
import { NotConfiguredGateway, getPaymentGateway } from "@/server/billing/gateway";

const checkoutInput = {
  organizationId: "org",
  userId: "user",
  planCode: "PRO" as const,
  cycle: "monthly" as const,
  successUrl: "http://localhost:3000/settings",
  cancelUrl: "http://localhost:3000/settings",
};

describe("catálogo de planos", () => {
  it("tem Basic, Profissional e Premium", () => {
    expect(PLANS.map((plan) => plan.code)).toEqual(["BASIC", "PRO", "PREMIUM"]);
    expect(isPlanCode("PRO")).toBe(true);
    expect(isPlanCode("ENTERPRISE")).toBe(false);
  });

  it("usa os preços definidos pelo usuário", () => {
    expect(PLANS.map((plan) => plan.priceCents)).toEqual([4999, 7999, 13999]);
    expect(PLANS.map((plan) => plan.priceLabel)).toEqual([
      "R$ 49,99/mês",
      "R$ 79,99/mês",
      "R$ 139,99/mês",
    ]);
  });

  it("expõe limites crescentes por plano", () => {
    expect(PLANS[0].limits.maxAdAccounts).toBeLessThan(PLANS[1].limits.maxAdAccounts);
    expect(PLANS[1].limits.maxAdAccounts).toBeLessThan(PLANS[2].limits.maxAdAccounts);
    expect(PLANS.map((plan) => plan.limits.allowAutoExecution)).toEqual([false, false, true]);
    expect(PLANS.map((plan) => plan.limits.maxReportsPerMonth)).toEqual([2, 10, null]);
    expect(PLANS.map((plan) => plan.limits.chatHistoryRetentionDays)).toEqual([7, 30, null]);
    expect(PLANS.map((plan) => plan.limits.maxAiRequestsPerMonth)).toEqual([5, 30, null]);
    expect(PLANS.map((plan) => plan.limits.maxOptimizationExecutionsPerMonth)).toEqual([1, 10, null]);
    expect(PLANS.map((plan) => plan.limits.maxUsers)).toEqual([1, 10, 50]);
    expect(PLANS.map((plan) => plan.limits.showAudienceInsights)).toEqual([false, true, true]);
  });

  it("declara recursos exclusivos do Premium", () => {
    expect(PREMIUM_FEATURES.map((feature) => feature.key)).toEqual([
      "AUTO_EXECUTION",
      "UNLIMITED_REPORTS",
      "UNLIMITED_HISTORY",
    ]);
  });
});

describe("gateway de pagamento", () => {
  it("falha explicitamente enquanto não configurado", async () => {
    const gateway = new NotConfiguredGateway();
    expect(gateway.configured).toBe(false);
    await expect(gateway.createCheckoutSession(checkoutInput)).rejects.toThrow("não configurado");
  });

  it("seleciona o gateway not configured sem chave do Stripe", () => {
    expect(getPaymentGateway().configured).toBe(false);
  });
});

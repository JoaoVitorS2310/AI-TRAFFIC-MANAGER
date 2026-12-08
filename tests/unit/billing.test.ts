import { describe, expect, it } from "vitest";
import { PLANS, isPlanCode } from "@/lib/plans/catalog";
import { NotConfiguredGateway } from "@/server/billing/gateway";

describe("catálogo de planos", () => {
  it("tem Basic, Profissional e Premium", () => {
    expect(PLANS.map((plan) => plan.code)).toEqual(["BASIC", "PRO", "PREMIUM"]);
    expect(isPlanCode("PRO")).toBe(true);
    expect(isPlanCode("ENTERPRISE")).toBe(false);
  });

  it("não inventa preços não definidos pelo usuário", () => {
    expect(PLANS.every((plan) => plan.priceCents === null)).toBe(true);
    expect(PLANS.every((plan) => plan.priceLabel === "Preço a definir")).toBe(true);
  });

  it("expõe limites crescentes por plano", () => {
    expect(PLANS[0].limits.maxAdAccounts).toBeLessThan(PLANS[1].limits.maxAdAccounts);
    expect(PLANS[1].limits.maxAdAccounts).toBeLessThan(PLANS[2].limits.maxAdAccounts);
    expect(PLANS.every((plan) => !plan.limits.allowAutoExecution)).toBe(true);
  });
});

describe("gateway de pagamento", () => {
  it("falha explicitamente enquanto não configurado", async () => {
    const gateway = new NotConfiguredGateway();
    expect(gateway.configured).toBe(false);
    await expect(
      gateway.createCheckoutSession({
        organizationId: "org",
        planCode: "PRO",
        successUrl: "http://localhost:3000/settings",
        cancelUrl: "http://localhost:3000/settings",
      }),
    ).rejects.toThrow("não configurado");
  });
});

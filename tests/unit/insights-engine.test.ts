import { describe, expect, it } from "vitest";
import { getDemoDashboardData } from "@/lib/demo/dashboard";
import { generateInsights } from "@/server/ai/insights-engine";
import type { AnalyticsContext } from "@/server/services/metrics";

function demoContext(): AnalyticsContext {
  const demo = getDemoDashboardData();
  return {
    source: "demo",
    label: demo.meta.label,
    period: demo.period,
    totals: {
      spendCents: demo.current.spendCents,
      leads: demo.current.leads,
      cplCents: demo.current.cplCents,
    },
    campaigns: demo.campaigns,
    ads: demo.ads,
    geo: demo.geo,
    daily: demo.timeseries,
  };
}

describe("motor determinístico de insights", () => {
  const context = demoContext();
  const insights = generateInsights(context);

  it("produz insights a partir das métricas fornecidas", () => {
    expect(insights.length).toBeGreaterThan(0);
    expect(insights.every((item) => item.description.length > 20)).toBe(true);
  });

  it("não inventa nomes de campanha nas evidências", () => {
    const knownNames = new Set(context.campaigns.map((campaign) => campaign.name));
    for (const insight of insights) {
      const name = insight.evidence.campaignName;
      if (typeof name === "string") expect(knownNames.has(name)).toBe(true);
    }
  });

  it("limita a quantidade de insights para não poluir o painel", () => {
    expect(insights.length).toBeLessThanOrEqual(10);
  });

  it("retorna vazio quando não há métricas", () => {
    const empty: AnalyticsContext = { ...context, campaigns: [], ads: [], geo: [] };
    expect(generateInsights(empty)).toEqual([]);
  });
});

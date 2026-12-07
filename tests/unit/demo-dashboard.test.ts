import { describe, expect, it } from "vitest";
import { DEMO_LABEL, getDemoDashboardData } from "@/lib/demo/dashboard";

describe("dados de demonstração", () => {
  const data = getDemoDashboardData();

  it("são explicitamente rotulados como demonstração", () => {
    expect(data.meta.source).toBe("demo");
    expect(data.meta.label).toBe(DEMO_LABEL);
  });

  it("geram 30 dias de série temporal consistente", () => {
    expect(data.timeseries).toHaveLength(30);
    expect(data.timeseries.every((day) => day.leads > 0 && day.spendCents > 0)).toBe(true);
  });

  it("calculam CPL a partir de investimento e leads", () => {
    const expected = Math.round(data.current.spendCents / data.current.leads);
    expect(data.current.cplCents).toBe(expected);
    expect(data.campaigns.every((campaign) => campaign.cplCents > 0)).toBe(true);
  });

  it("mantêm a soma geográfica igual ao total de leads do período", () => {
    const geoLeads = data.geo.reduce((total, item) => total + item.leads, 0);
    expect(Math.abs(geoLeads - data.current.leads)).toBeLessThanOrEqual(3);
  });
});

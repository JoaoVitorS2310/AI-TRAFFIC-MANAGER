import { describe, expect, it } from "vitest";
import { chunksOfDays, countLeads, deriveMetrics } from "@/server/integrations/meta/insights";
import { buildAuthorizationUrl } from "@/server/integrations/meta/oauth";

describe("parsing de insights da Meta", () => {
  it("soma leads de diferentes tipos de ação", () => {
    expect(
      countLeads([
        { action_type: "lead", value: "3" },
        { action_type: "onsite_conversion.lead_grouped", value: "2" },
        { action_type: "link.click", value: "99" },
      ]),
    ).toBe(5);
  });

  it("deriva CTR, CPC, CPM e CPL a partir de valores brutos", () => {
    const metrics = deriveMetrics({
      spend: "120.50",
      impressions: "10000",
      reach: "8000",
      clicks: "200",
      actions: [{ action_type: "lead", value: "5" }],
    });

    expect(metrics.spendCents).toBe(12050);
    expect(metrics.ctr).toBeCloseTo(0.02, 5);
    expect(metrics.cpcCents).toBeCloseTo(60.25, 5);
    expect(metrics.cpmCents).toBeCloseTo(1205, 5);
    expect(metrics.costPerLeadCents).toBe(2410);
  });

  it("não divide por zero quando não há cliques ou leads", () => {
    const metrics = deriveMetrics({ spend: "10", impressions: "0", clicks: "0" });
    expect(metrics.ctr).toBe(0);
    expect(metrics.cpcCents).toBe(0);
    expect(metrics.cpmCents).toBe(0);
    expect(metrics.costPerLeadCents).toBe(0);
  });

  it("divide janelas longas em blocos de no máximo 90 dias", () => {
    const chunks = chunksOfDays(new Date("2026-01-01"), new Date("2026-04-10"));
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.since <= chunk.until)).toBe(true);
    expect(chunks[0].since).toBe("2026-01-01");
    expect(chunks[chunks.length - 1].until).toBe("2026-04-10");
  });
});

describe("URL de autorização OAuth", () => {
  it("envia escopo mínimo, state e PKCE S256", () => {
    const url = new URL(
      buildAuthorizationUrl({ state: "abc123", codeChallenge: "challenge-value" }),
    );
    expect(url.origin + url.pathname).toBe("https://www.facebook.com/dialog/oauth");
    expect(url.searchParams.get("client_id")).toBe("test-app-id");
    expect(url.searchParams.get("scope")).toBe("ads_read,ads_management");
    expect(url.searchParams.get("state")).toBe("abc123");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("code_challenge")).toBe("challenge-value");
  });
});

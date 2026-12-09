import { describe, expect, it } from "vitest";
import { SYSTEM_PROMPT, buildChatPrompt } from "@/server/ai/prompt";
import { generateChatAnswer } from "@/server/ai/analysis";
import type { AnalyticsContext } from "@/server/services/metrics";

const context: AnalyticsContext = {
  source: "demo",
  label: "DEMONSTRAÇÃO",
  period: { start: "2026-11-09", end: "2026-12-08" },
  totals: { spendCents: 1_000_000, leads: 100, cplCents: 10_000 },
  campaigns: [
    {
      id: "c1",
      name: "Captação",
      status: "ACTIVE",
      spendCents: 1_000_000,
      leads: 100,
      cplCents: 10_000,
      ctr: 0.02,
      impressions: 1_000_000,
      clicks: 20_000,
      dailyBudgetCents: 50_000,
      variationPct: 0,
    },
  ],
  ads: [
    {
      id: "a1",
      name: "Vídeo",
      campaignName: "Captação",
      status: "ACTIVE",
      spendCents: 600_000,
      leads: 70,
      cplCents: 8_571,
      ctr: 0.03,
    },
    {
      id: "a2",
      name: "Estático",
      campaignName: "Captação",
      status: "ACTIVE",
      spendCents: 400_000,
      leads: 30,
      cplCents: 13_333,
      ctr: 0.01,
    },
  ],
  geo: [{ location: "Goiânia, GO", leads: 100, spendCents: 1_000_000, cplCents: 10_000 }],
  daily: [
    {
      date: "2026-12-08",
      label: "08/12",
      spendCents: 1_000_000,
      leads: 100,
      cplCents: 10_000,
      impressions: 1_000_000,
      clicks: 20_000,
    },
  ],
};

describe("IA especializada em tráfego pago", () => {
  it("treina o modelo com as métricas e o fluxo de aprovação", () => {
    expect(SYSTEM_PROMPT).toContain("Meta Ads");
    expect(SYSTEM_PROMPT).toContain("CPL");
    expect(SYSTEM_PROMPT).toContain("CTR");
    expect(SYSTEM_PROMPT).toContain("CPM");
    expect(SYSTEM_PROMPT).toContain("aprovação humana");
    expect(SYSTEM_PROMPT).toContain("fadiga");
    expect(buildChatPrompt(context, [], "Explique o CPL")).toContain("Explique o CPL");
  });

  it("responde CPM com a conta calculada a partir das métricas", async () => {
    const { answer, mode } = await generateChatAnswer(context, [], "Como está o CPM?");
    expect(mode).toBe("rules");
    expect(answer).toContain("CPM");
    expect(answer).toMatch(/R\$\s?10,00/);
  });

  it("explica que a IA não altera campanhas sozinha", async () => {
    const { answer } = await generateChatAnswer(context, [], "Voc altera minha campanha?");
    expect(answer).toContain("aprovação");
    expect(answer).not.toMatch(/alteração aplicada/i);
  });
});

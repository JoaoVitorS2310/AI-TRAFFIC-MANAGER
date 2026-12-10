import { describe, expect, it } from "vitest";
import { streamChatAnswer } from "@/server/ai/analysis";
import type { AnalyticsContext } from "@/server/services/metrics";

const context: AnalyticsContext = {
  source: "demo",
  label: "DEMONSTRAÇÃO",
  period: { start: "2026-11-09", end: "2026-12-08" },
  totals: { spendCents: 1_000_000, leads: 100, cplCents: 10_000, impressions: 1_000_000, clicks: 20_000 },
  campaigns: [],
  ads: [],
  geo: [],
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

async function collect(
  context: AnalyticsContext,
  message: string,
  insightContext?: Parameters<typeof streamChatAnswer>[3],
) {
  const stream = streamChatAnswer(context, [], message, insightContext);
  const chunks: string[] = [];
  for await (const chunk of stream.chunks) chunks.push(chunk);
  return { chunks, stream };
}

describe("stream do chat", () => {
  it("transmite o fallback determinístico em vários deltas sem chave de IA", async () => {
    const { chunks, stream } = await collect(context, "Como está o CPM?");
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join("")).toBe(stream.getAnswer());
    expect(stream.getAnswer()).toContain("CPM");
    expect(stream.getMode()).toBe("rules");
  });

  it("inclui o insight selecionado na resposta local", async () => {
    const { stream } = await collect(context, "O que significa este insight?", {
      title: "CPL alto",
      description: "CPL elevado",
      evidence: { cplCents: 10_000 },
      recommendation: "Revisar criativos",
      campaignName: "Captação",
    });
    expect(stream.getAnswer()).toContain('insight "CPL alto"');
    expect(stream.getAnswer()).toContain("campanha Captação");
  });
});

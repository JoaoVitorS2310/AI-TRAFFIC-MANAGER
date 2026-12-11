import { describe, expect, it } from "vitest";
import {
  explainVariation,
  GLOSSARY,
  statusFromVariation,
  type GlossaryTerm,
} from "../../src/components/dashboard/plain-language";

describe("semáforo do custo por conversa", () => {
  it("marca Bom quando ficou pelo menos 3% mais barato", () => {
    expect(statusFromVariation(-3).tone).toBe("good");
    expect(statusFromVariation(-12.4).label).toBe("Bom");
  });

  it("marca Melhorar quando ficou pelo menos 5% mais caro", () => {
    expect(statusFromVariation(5).tone).toBe("bad");
    expect(statusFromVariation(18).label).toBe("Melhorar");
  });

  it("marca Atenção na faixa neutra", () => {
    expect(statusFromVariation(-2.9).tone).toBe("warn");
    expect(statusFromVariation(0).label).toBe("Atenção");
    expect(statusFromVariation(4.9).tone).toBe("warn");
  });

  it("sempre traz uma explicação em português", () => {
    for (const pct of [-20, -3, 0, 5, 30]) {
      expect(statusFromVariation(pct).explanation.length).toBeGreaterThan(20);
    }
  });
});

describe("variação em linguagem humana", () => {
  it("usa 'mais barato' quando o custo cai", () => {
    expect(explainVariation(-12, true)).toBe("12% mais barato que no período anterior");
  });

  it("usa 'mais caro' quando o custo sobe", () => {
    expect(explainVariation(8, true)).toBe("8% mais caro que no período anterior");
  });

  it("inverte o sentido para valores onde mais é melhor", () => {
    expect(explainVariation(15, false)).toBe("15% a mais que no período anterior");
    expect(explainVariation(-7, false)).toBe("7% a menos que no período anterior");
  });

  it("trata zero sem dizer '0%'", () => {
    expect(explainVariation(0, true)).toBe("Praticamente igual ao período anterior");
  });
});

describe("glossário inline", () => {
  it("explica todos os termos técnicos usados no painel", () => {
    const terms: GlossaryTerm[] = [
      "investimento",
      "conversas",
      "custo por conversa",
      "CPL",
      "CTR",
      "CPM",
      "impressões",
      "cliques",
      "leads",
    ];
    for (const term of terms) expect(GLOSSARY[term].length).toBeGreaterThan(20);
  });
});

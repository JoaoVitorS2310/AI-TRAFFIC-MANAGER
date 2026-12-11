import { describe, expect, it } from "vitest";
import {
  budgetTextToCents,
  buildCampaignPreview,
  metaObjectiveFor,
  type CampaignAnswers,
} from "@/server/campaign-plans/preview";
import { normalizeBrazilianPhone } from "@/server/notifications/whatsapp";
import { PIX_UNAVAILABLE } from "@/server/credits/service";

const answers = (overrides: Partial<CampaignAnswers> = {}): CampaignAnswers => ({
  objective: "Contatos no WhatsApp",
  niche: "Clínica de estética",
  city: "Goiânia, GO",
  link: "https://wa.me/62999990000",
  budget: "R$ 1.500,00",
  video: "Roteiro guiado pela IA",
  placements: "Instagram e Facebook",
  needed: ["Roteiro aprovado"],
  ...overrides,
});

describe("orçamento informado pelo usuário", () => {
  it("converte valor pt-BR para centavos", () => {
    expect(budgetTextToCents("R$ 1.500,00")).toBe(150000);
    expect(budgetTextToCents("1500")).toBe(150000);
  });

  it("não inventa orçamento quando não há número", () => {
    expect(budgetTextToCents("Prefiro não informar agora")).toBeNull();
    expect(buildCampaignPreview(answers({ budget: "Prefiro não informar agora" })).budget.dailyBudgetCents).toBeNull();
  });

  it("calcula diário = mensal ÷ 30 a partir do valor informado", () => {
    const preview = buildCampaignPreview(answers());
    expect(preview.budget.monthlyBudgetCents).toBe(150000);
    expect(preview.budget.dailyBudgetCents).toBe(5000);
    expect(preview.publication.status).toBe("Rascunho");
  });
});

describe("mapeamento de objetivo", () => {
  it("mapeia objetivos conhecidos", () => {
    expect(metaObjectiveFor(answers({ objective: "Seguidores no Instagram" }))).toBe("OUTCOME_AWARENESS");
    expect(metaObjectiveFor(answers())).toBe("OUTCOME_LEADS");
    expect(metaObjectiveFor(answers({ objective: "Vendas no site" }))).toBe("OUTCOME_SALES");
  });

  it("não publica objetivo desconhecido", () => {
    expect(metaObjectiveFor(answers({ objective: "Não sei", placements: "A definir" }))).toBeNull();
  });
});

describe("telefone e pagamento", () => {
  it("normaliza números brasileiros", () => {
    expect(normalizeBrazilianPhone("62 99999-0000")).toBe("+5562999990000");
    expect(normalizeBrazilianPhone("+55 62 99999-0000")).toBe("+5562999990000");
    expect(normalizeBrazilianPhone("123")).toBeNull();
  });

  it("não gera PIX falso sem gateway", () => {
    expect(PIX_UNAVAILABLE).toEqual({ available: false, reason: "Gateway PIX não configurado" });
  });
});

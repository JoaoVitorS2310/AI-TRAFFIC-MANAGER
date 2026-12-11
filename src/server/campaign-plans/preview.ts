import { z } from "zod";

/** Contrato exato enviado pelo wizard. Nada além disso entra no plano. */
export const campaignAnswersSchema = z.object({
  objective: z.string().trim().max(300),
  niche: z.string().trim().max(300),
  city: z.string().trim().max(300),
  link: z.string().trim().max(500),
  budget: z.string().trim().max(120),
  video: z.string().trim().max(300),
  placements: z.string().trim().max(500),
  needed: z.array(z.string().trim().max(300)).max(20),
});

export type CampaignAnswers = z.infer<typeof campaignAnswersSchema>;

export const createCampaignPlanSchema = z.object({ answers: campaignAnswersSchema });

const MAX_MONTHLY_CENTS = 100_000_000; // R$ 1.000.000,00 — teto de sanidade, não preço.

/**
 * Converte somente um valor numérico presente no texto informado.
 * Aceita formatos pt-BR (1.500,00) e simples (1500, 1500.50).
 * Se não houver número, devolve null — nunca inventa orçamento.
 */
export function budgetTextToCents(raw: string): number | null {
  const match = raw.match(/\d[\d.,]*/);
  if (!match) return null;

  let token = match[0];
  let reais: number;

  if (token.includes(",")) {
    token = token.replace(/\./g, "").replace(",", ".");
    reais = Number(token);
  } else if (/^\d{1,3}(\.\d{3})+$/.test(token)) {
    reais = Number(token.replace(/\./g, ""));
  } else {
    reais = Number(token);
  }

  if (!Number.isFinite(reais) || reais <= 0) return null;
  const cents = Math.round(reais * 100);
  if (cents <= 0 || cents > MAX_MONTHLY_CENTS) return null;
  return cents;
}

/** Prévia determinística: apenas respostas do body + regra pública de cálculo. */
export function buildCampaignPreview(answers: CampaignAnswers) {
  const monthlyBudgetCents = budgetTextToCents(answers.budget);
  const dailyBudgetCents = monthlyBudgetCents === null ? null : Math.round(monthlyBudgetCents / 30);

  return {
    title: "Prévia da campanha",
    sections: [
      { label: "Objetivo", value: answers.objective || "Não informado" },
      { label: "Público/nicho", value: answers.niche || "Não informado" },
      { label: "Cidade ou região", value: answers.city || "Não informado" },
      { label: "Link", value: answers.link || "Não informado" },
      { label: "Vídeo", value: answers.video || "Não informado" },
      { label: "Onde vai aparecer", value: answers.placements || "Não informado" },
      {
        label: "O que será necessário",
        value: answers.needed.length > 0 ? answers.needed.join("; ") : "Não informado",
      },
    ],
    budget: {
      informed: answers.budget,
      monthlyBudgetCents,
      dailyBudgetCents,
      note:
        monthlyBudgetCents === null
          ? "Informe um valor para calcular"
          : "Valor informado convertido para centavos; diário = mensal ÷ 30.",
    },
    publication: {
      status: "Rascunho",
      note: "Nada foi publicado. Publicação exige aprovação, conexão Meta e liberação explícita.",
    },
  };
}

/** Mapeamento técnico explícito: se o objetivo não for reconhecido, não publicamos. */
export function metaObjectiveFor(answers: CampaignAnswers): string | null {
  const text = `${answers.objective} ${answers.placements}`.toLocaleLowerCase("pt-BR");
  if (/seguidor|awareness|reconhecimento|alcance/i.test(text)) return "OUTCOME_AWARENESS";
  if (/whatsapp|contato|lead|mensagem|conversa/i.test(text)) return "OUTCOME_LEADS";
  if (/venda|convers|compra/i.test(text)) return "OUTCOME_SALES";
  if (/tr.fego|site|visita|clique|link/i.test(text)) return "OUTCOME_TRAFFIC";
  return null;
}

export function campaignNameFor(answers: CampaignAnswers) {
  const parts = [answers.niche, answers.objective, answers.city].filter((value) => value.length > 0);
  return (parts.length > 0 ? parts.join(" · ") : "Campanha sem nome").slice(0, 100);
}

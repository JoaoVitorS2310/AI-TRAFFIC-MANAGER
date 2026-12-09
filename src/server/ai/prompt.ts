import { contextSummary, type AnalyticsContext } from "@/server/services/metrics";
import type { InsightDraft } from "./insights-engine";

export const SYSTEM_PROMPT = `Você é um analista de tráfego pago sênior, especializado em Meta Ads.
REGRAS OBRIGATÓRIAS:
1. Use APENAS os números presentes no JSON fornecido. Nunca invente, arredonde ou estimé métricas.
2. Se algum dado estiver ausente, diga explicitamente que não está disponível.
3. Escreva em português brasileiro, de forma direta e compreensível para um gestor.
4. Explique o raciocínio conectando evidência → diagnóstico → recomendação.
5. NUNCA execute nem afirme ter executado alterações em campanhas. Recomendações são sugestões sujeitas à aprovação humana.
6. Quando a origem dos dados for "demo", deixe claro que são dados fictícios de demonstração.
7. Não sugira valores monetários que não estejam no JSON (exceto orientações qualitativas como "aumento gradual").
8. Se houver perfil da empresa no JSON, use ramo, objetivo, cidades e desafio para adaptar a recomendação — sem inventar dados que não estejam lá.
9. Quando uma campanha específica estiver selecionada, analise apenas ela e diga isso explicitamente.`;

export function buildRefinePrompt(
  context: AnalyticsContext,
  drafts: InsightDraft[],
  userMessage?: string,
) {
  return `Contexto de métricas (JSON):
${JSON.stringify(contextSummary(context), null, 2)}

Insights já calculados por regras determinísticas (não altere os números, apenas reescreva as explicações):
${JSON.stringify(
  drafts.map((draft, index) => ({
    index,
    type: draft.type,
    title: draft.title,
    description: draft.description,
    recommendation: draft.recommendation,
    evidence: draft.evidence,
  })),
  null,
  2,
)}

${userMessage ? `Preocupação informada pelo usuário: ${userMessage}` : ""}

Reescreva description e recommendation de cada insight mantendo todos os números originais. Responda somente no formato solicitado.`;
}

export function buildChatPrompt(
  context: AnalyticsContext,
  analysis: InsightDraft[],
  message: string,
  insightContext?: {
    title: string;
    description: string;
    evidence: Record<string, unknown>;
    recommendation: string;
    campaignName?: string | null;
  } | null,
) {
  return `Você recebeu esta mensagem do cliente: "${message}"

${insightContext ? `Insight selecionado pelo usuário:
${JSON.stringify(insightContext, null, 2)}` : ""}

Métricas disponíveis (JSON):
${JSON.stringify(contextSummary(context), null, 2)}

Insights calculados:
${JSON.stringify(analysis.map((item) => ({ title: item.title, description: item.description, recommendation: item.recommendation })), null, 2)}

Investigue possíveis causas usando somente esses dados, relacione a preocupação do cliente com os indicadores e sugira melhorias. Se a informação necessária não existir no JSON, peça o dado faltante em vez de supor. Responda em português brasileiro.`;
}

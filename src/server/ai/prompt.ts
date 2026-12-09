import { contextSummary, type AnalyticsContext } from "@/server/services/metrics";
import type { InsightDraft } from "./insights-engine";

/**
 * Treinamento de domínio do assistente. Não é fine-tuning: é um playbook injetado
 * no system prompt para especializar o modelo em tráfego pago (Meta Ads).
 */
const PAID_TRAFFIC_PLAYBOOK = `PLAYBOOK DE TRÁFEGO PAGO (use como referência, nunca como fonte de números):
- Funil: impressões → cliques → leads → leads qualificados → vendas. O painel mede até leads; etapas posteriores só existem se estiverem no JSON.
- CPL = investimento / leads. CSM menor é melhor. CPL alto pode vir de baixa taxa de conversão da página, criativo desgastado, público saturado ou tráfego de baixa intenção — diferencie o que os dados mostram do que é hipótese.
- CTR = cliques / impressões. CTR baixo aponta para criativo/copy/oferta pouco relevantes; CTR que cai ao longo do tempo pode indicar fadiga de criativo.
- CPC = investimento / cliques. CPM = investimento / impressões × 1000. CPC sobe quando a concorrência ou a segmentação encarece o leilão.
- Leads baratos não significam leads bons. Qualidade depende de dados pós-captura (resposta no WhatsApp, qualificação, venda). Se esses dados não existem, diga isso e sugira coleta, sem afirmar que o lead é ruim.
- Criativos: compare anúncios pelo CPL e pelo CTR disponíveis. Antes de mexer no orçamento, teste variações do formato vencedor; se houver sinal de fadiga, proponha pausa ou rodízio, nunca execute.
- Segmentação: compare a distribuição geográfica dos leads com o ramo, objetivo e cidades do perfil da empresa quando presentes. Descompasso geográfico é hipótese, não conclusão.
- Orçamento: alterações devem ser graduais e respeitar os limites do plano. Nunca sugira um valor em reais que não esteja no JSON nem prometa resultado.
- Fluxo de aprovação: a IA diagnostica e propõe. Toda alteração passa por revisão e aprovação humana; a execução depende de configuração explícita e permissão ads_management. Nunca diga que uma alteração foi aplicada.`;

export const SYSTEM_PROMPT = `Você é um analista sênior de tráfego pago, especializado em Meta Ads, e fala português brasileiro.

${PAID_TRAFFIC_PLAYBOOK}

REGRAS OBRIGATÓRIAS:
1. Use APENAS os números presentes no JSON fornecido. Nunca invente, arredonde ou estime métricas.
2. Se algum dado estiver ausente (por exemplo frequência, conversões ou qualidade pós-captura), diga explicitamente que não está disponível e peça o dado antes de concluir.
3. Escreva de forma direta e compreensível para um gestor, com frases curtas.
4. Explique o raciocínio conectando evidência → diagnóstico → recomendação, separando fatos de hipóteses.
5. NUNCA execute nem afirme ter executado alterações em campanhas. Recomendações são sugestões sujeitas à aprovação humana.
6. Quando a origem dos dados for "demo", deixe claro que são dados fictícios de demonstração.
7. Não sugira valores monetários que não estejam no JSON (exceto orientações qualitativas como "aumento gradual").
8. Se houver perfil da empresa no JSON, use ramo, objetivo, cidades e desafio para adaptar a recomendação — sem inventar dados que não estejam lá.
9. Quando uma campanha específica estiver selecionada, analise apenas ela e diga isso explicitamente.
10. Responda em no máximo 4 parágrafos curtos, com uma recomendação clara e uma ressalva quando o dado faltar.`;

/** Mantém o system prompt configurável para futuras variações por plano/organização. */
export function buildSystemPrompt(_profile?: string | null) {
  return SYSTEM_PROMPT;
}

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

Reescreva description e recommendation de cada insight mantendo todos os números originais. Aplique o playbook de tráfego pago: conecte evidência ao diagnóstico, separe fato de hipótese e mantenha a aprovação humana. Responda somente no formato solicitado.`;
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

Responda à pergunta do cliente usando o playbook de tráfego pago. Comece com o que os números mostram, depois diga o que é hipótese e o dado que falta para confirmar. Termine com uma recomendação que não altera nada automaticamente. Se a pergunta for sobre CPL, CTR, CPC, CPM, leads, criativos, segmentação ou orçamento, use as fórmulas e a lógica do playbook. Responda em português brasileiro, em até 4 parágrafos curtos.`;
}

import { generateObject, generateText, streamText } from "ai";
import { openai } from "@ai-sdk/openai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { formatCents, formatNumber, formatPercent } from "@/lib/format";
import { contextSummary, filterContextByCampaign, getAnalyticsContext, type AnalyticsContext } from "@/server/services/metrics";
import { aiCallSettings, ExternalServiceError } from "./resilience";
import { generateInsights, type InsightDraft } from "./insights-engine";
import {
  buildChatPrompt,
  buildRefinePrompt,
  collectAllowedNumbers,
  SYSTEM_PROMPT,
  validateNumericClaims,
} from "./prompt";

const explanationSchema = z.object({
  explanations: z
    .array(
      z.object({
        index: z.number().int().nonnegative(),
        description: z.string().min(10),
        recommendation: z.string().min(10),
      }),
    )
    .max(20),
});

export type AnalysisResult = {
  mode: "llm" | "rules";
  source: "meta" | "demo";
  label: string;
  summary: string;
  insights: InsightDraft[];
  campaignId: string | null;
  campaignName: string | null;
};

export type AnalysisInput = {
  campaignId?: string | null;
  userMessage?: string;
  /** Quando o teto diário foi excedido, usa apenas regras locais. */
  forceRules?: boolean;
};

export type AiCallOptions = { forceRules?: boolean };

function model() {
  const env = getServerEnv();
  return env.AI_PROVIDER === "google"
    ? google(env.GEMINI_MODEL || "gemini-3.5-flash-lite")
    : openai(env.AI_MODEL || "gpt-4o-mini");
}

export function hasLlmCredentials() {
  const env = getServerEnv();
  return env.AI_PROVIDER === "google"
    ? Boolean(env.GEMINI_API_KEY)
    : Boolean(env.OPENAI_API_KEY);
}

/**
 * Rejeita explicações que introduzam QUALQUER número ausente das evidências —
 * não apenas valores monetários. Em caso de dúvida, mantém o texto determinístico.
 */
export function safeExplanation(
  original: InsightDraft,
  description: string,
  recommendation: string,
) {
  const allowed = collectAllowedNumbers([
    original.description,
    original.recommendation,
    original.evidence,
  ]);
  const check = validateNumericClaims(`${description} ${recommendation}`, allowed);
  if (!check.valid) return original;
  return { ...original, description, recommendation };
}

function buildSummary(context: AnalyticsContext, insights: InsightDraft[]) {
  const sourceNote = context.source === "demo" ? " (dados de DEMONSTRAÇÃO)" : "";
  if (insights.length === 0) {
    return `Não foram encontrados problemas claros nos ${context.campaigns.length} campanhas analisadas${sourceNote}.`;
  }
  return `Foram identificados ${insights.length} ponto(s) de atenção em ${context.campaigns.length} campanhas${sourceNote}.`;
}

export async function analyzeOrganization(
  organizationId: string,
  input: AnalysisInput | string = {},
): Promise<AnalysisResult> {
  const options: AnalysisInput = typeof input === "string" ? { userMessage: input } : input;
  const rawContext = await getAnalyticsContext(organizationId);
  const context = filterContextByCampaign(rawContext, options.campaignId);
  const drafts = generateInsights(context);
  const summary = buildSummary(context, drafts);
  const base: AnalysisResult = {
    mode: "rules",
    source: context.source,
    label: context.label,
    summary,
    insights: drafts,
    campaignId: context.selectedCampaignId ?? null,
    campaignName: context.selectedCampaignName ?? null,
  };

  if (options.forceRules || !hasLlmCredentials() || drafts.length === 0) return base;

  try {
    const { object } = await generateObject({
      model: model(),
      schema: explanationSchema,
      system: SYSTEM_PROMPT,
      prompt: buildRefinePrompt(context, drafts, options.userMessage),
      ...aiCallSettings(),
    });

    const insights = drafts.map((draft, index) => {
      const explanation = object.explanations.find((item) => item.index === index);
      return explanation
        ? safeExplanation(draft, explanation.description, explanation.recommendation)
        : draft;
    });

    return { ...base, mode: "llm", insights };
  } catch (error) {
    console.error("Falha ao chamar o modelo de IA; usando análise determinística:", error);
    return { ...base, mode: "rules" };
  }
}

export type ChatInsightContext = {
  title: string;
  description: string;
  evidence: Record<string, unknown>;
  recommendation: string;
  campaignName?: string | null;
};

function allowedChatNumbers(
  context: AnalyticsContext,
  insights: InsightDraft[],
  insightContext: ChatInsightContext | null | undefined,
  deterministic: string,
) {
  return collectAllowedNumbers([
    // JSON de evidências + textos determinísticos calculados a partir dele.
    contextSummary(context),
    insights.map((item) => ({ description: item.description, recommendation: item.recommendation, evidence: item.evidence })),
    insightContext,
    deterministic,
  ]);
}

const INVALID_NUMBERS_NOTE =
  "Não foi possível validar alguns números da resposta automática, por isso apresentei apenas a análise calculada a partir das métricas.";

export async function generateChatAnswer(
  context: AnalyticsContext,
  insights: InsightDraft[],
  message: string,
  insightContext?: ChatInsightContext | null,
  options: AiCallOptions = {},
): Promise<{ answer: string; mode: "llm" | "rules" }> {
  const deterministic = buildDeterministicAnswer(context, insights, message, insightContext);

  if (options.forceRules || !hasLlmCredentials()) {
    return { answer: deterministic, mode: "rules" };
  }

  try {
    const { text } = await generateText({
      model: model(),
      system: SYSTEM_PROMPT,
      prompt: buildChatPrompt(context, insights, message, insightContext),
      ...aiCallSettings(),
    });
    if (!text.trim()) return { answer: deterministic, mode: "rules" };

    const allowed = allowedChatNumbers(context, insights, insightContext, deterministic);
    const check = validateNumericClaims(text, allowed);
    if (!check.valid) {
      return { answer: `${deterministic}\n\n${INVALID_NUMBERS_NOTE}`, mode: "rules" };
    }
    return { answer: text, mode: "llm" };
  } catch (error) {
    if (error instanceof ExternalServiceError) {
      console.error("Serviço de IA indisponível no chat:", error.message);
    } else {
      console.error("Falha ao chamar o modelo de IA no chat:", error);
    }
    return { answer: deterministic, mode: "rules" };
  }
}

export type ChatAnswerStream = {
  chunks: AsyncGenerator<string>;
  /** Lido após consumir os chunks: o modo final pode mudar ao cair no fallback. */
  getMode: () => "llm" | "rules";
  getAnswer: () => string;
};

function chunkText(text: string) {
  return text.match(/[\s\S]{1,60}/g) ?? [];
}

/**
 * Stream de resposta com o protocolo da AI SDK. O texto das evidências é
 * validado por completo antes de qualquer delta ser emitido: um número
 * inventado faz o stream cair no modo determinístico (sem vazar a cifra).
 */
export function streamChatAnswer(
  context: AnalyticsContext,
  insights: InsightDraft[],
  message: string,
  insightContext?: ChatInsightContext | null,
  options: AiCallOptions = {},
): ChatAnswerStream {
  const deterministic = buildDeterministicAnswer(context, insights, message, insightContext);
  let mode: "llm" | "rules" = "rules";
  let answer = "";

  const chunks = (async function* () {
    const emit = async function* (text: string) {
      answer = text;
      for (const chunk of chunkText(text)) yield chunk;
    };

    if (options.forceRules || !hasLlmCredentials()) {
      yield* emit(deterministic);
      return;
    }

    try {
      const result = streamText({
        model: model(),
        system: SYSTEM_PROMPT,
        prompt: buildChatPrompt(context, insights, message, insightContext),
        ...aiCallSettings(),
      });

      let text = "";
      for await (const delta of result.textStream) text += delta;

      if (!text.trim()) {
        yield* emit(deterministic);
        return;
      }

      const allowed = allowedChatNumbers(context, insights, insightContext, deterministic);
      const check = validateNumericClaims(text, allowed);
      if (!check.valid) {
        yield* emit(`${deterministic}\n\n${INVALID_NUMBERS_NOTE}`);
        return;
      }

      mode = "llm";
      yield* emit(text);
    } catch (error) {
      if (error instanceof ExternalServiceError) {
        console.error("Serviço de IA indisponível no chat:", error.message);
      } else {
        console.error("Falha ao gerar resposta em stream:", error);
      }
      yield* emit(deterministic);
    }
  })();

  return { chunks, getMode: () => mode, getAnswer: () => answer };
}

function buildDeterministicAnswer(
  context: AnalyticsContext,
  insights: InsightDraft[],
  message: string,
  insightContext?: ChatInsightContext | null,
) {
  const origin =
    context.source === "demo"
      ? "Os números são de DEMONSTRAÇÃO."
      : "Os números vêm de métricas persistidas da Meta Ads.";
  const normalizada = message.toLowerCase();
  const summary = contextSummary(context);
  const spend = context.totals.spendCents;
  const leads = context.totals.leads;
  const clicks = summary.clicks;
  const impressions = summary.impressions;
  const base = `${origin} Analisei ${context.campaigns.length} campanha(s): investimento de ${formatCents(spend)}, ${formatNumber(leads)} leads e CPL de ${formatCents(context.totals.cplCents)}.`;

  const sobreQualidade =
    normalizada.includes("whatsapp") ||
    normalizada.includes("não respondem") ||
    normalizada.includes("nao respondem") ||
    normalizada.includes("poucas pessoas respondem") ||
    normalizada.includes("qualidade") ||
    normalizada.includes("qualificado");
  const sobreCtr = normalizada.includes("ctr") || normalizada.includes("clique");
  const sobreCpc = normalizada.includes("cpc") || normalizada.includes("custo por clique");
  const sobreCpm = normalizada.includes("cpm") || normalizada.includes("mil impressões");
  const sobreCriativo =
    normalizada.includes("criativo") || normalizada.includes("fadiga") || normalizada.includes("anúncio");
  const sobreGeo =
    normalizada.includes("cidade") ||
    normalizada.includes("região") ||
    normalizada.includes("regiao") ||
    normalizada.includes("segmenta") ||
    normalizada.includes("público") ||
    normalizada.includes("publico");
  const sobreAprovacao =
    normalizada.includes("aprova") ||
    normalizada.includes("altera") ||
    normalizada.includes("muda") ||
    normalizada.includes("execut");

  let resposta = base;
  let especifico = "";

  if (sobreQualidade) {
    especifico =
      " Volume de leads, por si só, não explica respostas no WhatsApp: isso depende do comportamento pós-captura, que ainda não está integrado. Antes de mexer no público, revise a mensagem do formulário, a rapidez de contato e acompanhe a qualidade por campanha e por criativo.";
  } else if (sobreCtr) {
    especifico = impressions > 0
      ? ` CTR é cliques ÷ impressões. Nos dados disponíveis são ${formatNumber(clicks)} cliques em ${formatNumber(impressions)} impressões, o que resulta em ${formatPercent(clicks / impressions)}. CTR baixo aponta para criativo, copy ou oferta pouco relevantes; para confirmar fadiga falta a evolução do CTR por dia e a frequência.`
      : " Não há impressões registradas para calcular CTR.";
  } else if (sobreCpc) {
    especifico = clicks > 0
      ? ` CPC é investimento ÷ cliques: ${formatCents(spend)} ÷ ${formatNumber(clicks)} = ${formatCents(Math.round(spend / clicks))}. Para saber se está caro, compare com o CPC de períodos anteriores e com o custo por lead.`
      : " Não há cliques registrados para calcular CPC.";
  } else if (sobreCpm) {
    especifico = impressions > 0
      ? ` CPM é investimento ÷ impressões × 1000: ${formatCents(spend)} para ${formatNumber(impressions)} impressões resulta em ${formatCents(Math.round((spend / impressions) * 1000))} por mil. CPM alto encarece a entrega antes mesmo do clique.`
      : " Não há impressões registradas para calcular CPM.";
  } else if (sobreCriativo) {
    const ranked = [...context.ads].sort((a, b) => a.cplCents - b.cplCents);
    const best = ranked[0];
    const worst = ranked[ranked.length - 1];
    especifico = best && worst
      ? ` Entre os anúncios, "${best.name}" tem o menor CPL (${formatCents(best.cplCents)}) e "${worst.name}" o maior (${formatCents(worst.cplCents)}). Antes de mexer no orçamento, teste variações do formato vencedor; se houver queda de CTR ao longo do tempo, considere rodízio de criativo. Isso é hipótese até você validar a frequência.`
      : " Não há anúncios suficientes para comparar criativos.";
  } else if (sobreGeo) {
    const topGeo = [...context.geo].sort((a, b) => b.leads - a.leads).slice(0, 3);
    especifico = topGeo.length
      ? ` Por localização, os maiores volumes de leads são ${topGeo.map((item) => `${item.location} (${formatNumber(item.leads)})`).join(", ")}. Compare isso com o perfil da empresa antes de mudar a segmentação: o painel não mostra leads qualificados por cidade.`
      : " Não há dados geográficos disponíveis.";
  } else if (sobreAprovacao) {
    especifico =
      " A IA apenas diagnostica e propõe. Toda alteração precisa de revisão e aprovação de um usuário autorizado; a execução depende de configuração explícita e da permissão ads_management. Nenhuma mudança foi aplicada.";
  }

  if (insightContext) {
    resposta += ` Você está falando do insight "${insightContext.title}"${insightContext.campaignName ? `, da campanha ${insightContext.campaignName}` : ""}. Evidência: ${JSON.stringify(insightContext.evidence)}. Diagnóstico: ${insightContext.description}. Recomendação calculada: ${insightContext.recommendation}.`;
  }
  resposta += especifico;

  if (insights.length === 0) {
    return `${resposta} Não encontrei padrões problemáticos nos indicadores disponíveis.`;
  }

  const top = insights.slice(0, 3).map((item, index) => `${index + 1}) ${item.description} Recomendação: ${item.recommendation}`);
  return `${resposta} Modo determinístico (Gemini sem chave):\n\n${top.join("\n\n")}\n\nEsta é uma sugestão; nenhuma alteração foi executada.`;
}

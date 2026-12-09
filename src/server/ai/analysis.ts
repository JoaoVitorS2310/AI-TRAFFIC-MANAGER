import { generateObject, generateText } from "ai";
import { openai } from "@ai-sdk/openai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { contextSummary, filterContextByCampaign, getAnalyticsContext, type AnalyticsContext } from "@/server/services/metrics";
import { generateInsights, type InsightDraft } from "./insights-engine";
import { buildChatPrompt, buildRefinePrompt, SYSTEM_PROMPT } from "./prompt";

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
};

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

function currencyValues(text: string) {
  return text.match(/R\$\s?\d[\d.,]*/g) ?? [];
}

/** Rejeita explicações que introduzam valores monetários ausentes das evidências. */
function safeExplanation(original: InsightDraft, description: string, recommendation: string) {
  const allowed = new Set(
    currencyValues(
      [original.description, original.recommendation, ...Object.values(original.evidence).map(String)].join(" "),
    ),
  );
  const proposed = currencyValues(`${description} ${recommendation}`);
  if (proposed.some((value) => !allowed.has(value))) {
    return original;
  }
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

  if (!hasLlmCredentials() || drafts.length === 0) return base;

  try {
    const { object } = await generateObject({
      model: model(),
      schema: explanationSchema,
      system: SYSTEM_PROMPT,
      prompt: buildRefinePrompt(context, drafts, options.userMessage),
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
    return base;
  }
}

export type ChatInsightContext = {
  title: string;
  description: string;
  evidence: Record<string, unknown>;
  recommendation: string;
  campaignName?: string | null;
};

export async function generateChatAnswer(
  context: AnalyticsContext,
  insights: InsightDraft[],
  message: string,
  insightContext?: ChatInsightContext | null,
): Promise<{ answer: string; mode: "llm" | "rules" }> {
  const deterministic = buildDeterministicAnswer(context, insights, message, insightContext);

  if (!hasLlmCredentials()) {
    return { answer: deterministic, mode: "rules" };
  }

  try {
    const { text } = await generateText({
      model: model(),
      system: SYSTEM_PROMPT,
      prompt: buildChatPrompt(context, insights, message, insightContext),
    });
    if (!text.trim()) return { answer: deterministic, mode: "rules" };

    const allowed = new Set(currencyValues(JSON.stringify(contextSummary(context))).join(" "));
    const proposed = currencyValues(text);
    const safe = proposed.every((value) => allowed.has(value));
    return {
      answer: safe ? text : `${deterministic}\n\nNão foi possível validar alguns números da resposta automática, por isso apresentei apenas a análise calculada a partir das métricas.`,
      mode: "llm",
    };
  } catch (error) {
    console.error("Falha ao chamar o modelo de IA no chat:", error);
    return { answer: deterministic, mode: "rules" };
  }
}

function buildDeterministicAnswer(
  context: AnalyticsContext,
  insights: InsightDraft[],
  message: string,
  insightContext?: ChatInsightContext | null,
) {
  const origin = context.source === "demo" ? "Os números são de DEMONSTRAÇÃO." : "Os números vêm de métricas persistidas da Meta Ads.";
  const normalizada = message.toLowerCase();
  const sobreQualidade =
    normalizada.includes("whatsapp") ||
    normalizada.includes("não respondem") ||
    normalizada.includes("nao respondem") ||
    normalizada.includes("poucas pessoas respondem") ||
    normalizada.includes("qualidade");

  let resposta = `${origin} Analisei ${context.campaigns.length} campanha(s), ${context.totals.leads} leads e CPL de R$ ${(context.totals.cplCents / 100).toFixed(2).replace(".", ",")}.`;

  if (insightContext) {
    resposta += ` Você está falando do insight "${insightContext.title}"${insightContext.campaignName ? `, da campanha ${insightContext.campaignName}` : ""}. Evidência: ${JSON.stringify(insightContext.evidence)}. Diagnóstico: ${insightContext.description}. Recomendação calculada: ${insightContext.recommendation}.`;
  }

  if (sobreQualidade) {
    resposta +=
      " A quantidade de leads por si só não explica respostas no WhatsApp: esse dado depende do comportamento pós-captura, que ainda não está integrado. Antes de mexer no público, vale revisar a mensagem do formulário, a rapidez de contato e a qualidade do lead por campanha/com criativo.";
  }

  if (insights.length === 0) {
    return `${resposta} Não encontrei padrões problemáticos nos indicadores disponíveis.`;
  }

  const top = insights.slice(0, 3).map((item, index) => `${index + 1}) ${item.description} Recomendação: ${item.recommendation}`);
  return `${resposta} Modo determinístico (sem modelo configurado):\n\n${top.join("\n\n")}\n\nEsta é uma sugestão; nenhuma alteração foi executada.`;
}

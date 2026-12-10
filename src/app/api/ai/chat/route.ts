import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { getPlanLimits } from "@/lib/plans/limits";
import { effectivePlanCode } from "@/server/billing/subscriptions";
import { checkAiQuota, recordUsage } from "@/server/billing/usage";
import { prisma } from "@/server/db/prisma";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { filterContextByCampaign, getAnalyticsContext } from "@/server/services/metrics";
import { streamChatAnswer, type ChatInsightContext } from "@/server/ai/analysis";
import { generateInsights } from "@/server/ai/insights-engine";
import { getInsight } from "@/server/ai/insights-store";
import {
  checkDailyAiBudget,
  estimateTokens,
  friendlyErrorMessage,
  recordAiCost,
} from "@/server/ai/resilience";
import {
  appendMessage,
  createConversation,
  findConversationMessage,
  getConversation,
  listConversations,
  recordFeedback,
  recordMessageFeedback,
} from "@/server/services/chat";

const messageSchema = z.object({
  action: z.literal("message").optional(),
  conversationId: z.string().cuid().optional(),
  insightId: z.string().cuid().optional(),
  message: z.string().trim().min(1).max(2000),
});

const feedbackSchema = z.object({
  action: z.literal("feedback"),
  conversationId: z.string().cuid(),
  messageId: z.string().min(1).max(80),
  sentiment: z.enum(["POSITIVE", "NEGATIVE"]),
  excerpt: z.string().max(500).optional(),
});

const postSchema = z.union([feedbackSchema, messageSchema]);

export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    const url = new URL(request.url);
    const conversationId = url.searchParams.get("conversationId");

    if (conversationId) {
      const conversation = await getConversation(tenant.organizationId, conversationId);
      if (!conversation) return NextResponse.json({ error: "Conversação não encontrada" }, { status: 404 });
      return NextResponse.json({ conversation });
    }

    const subscription = await prisma.subscription.findUnique({
      where: { organizationId: tenant.organizationId },
      select: { planCode: true, status: true, currentPeriodEnd: true },
    });
    const retentionDays = getPlanLimits(effectivePlanCode(subscription)).chatHistoryRetentionDays;
    const since = retentionDays
      ? new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000)
      : undefined;
    const conversations = await listConversations(tenant.organizationId, tenant.userId, since);
    return NextResponse.json({ conversations, retentionDays });
  } catch (error) {
    console.error("Falha ao carregar conversas:", error);
    return NextResponse.json(
      { error: friendlyErrorMessage(error, "Não foi possível carregar as conversas.") },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const parsed = postSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Mensagem inválida" }, { status: 400 });

  // Feedback positivo/negativo por mensagem (ClientFeedback).
  if (parsed.data.action === "feedback") {
    try {
      const conversation = await getConversation(tenant.organizationId, parsed.data.conversationId);
      if (!conversation) return NextResponse.json({ error: "Conversação não encontrada" }, { status: 404 });
      const message = await findConversationMessage(
        tenant.organizationId,
        parsed.data.conversationId,
        parsed.data.messageId,
      );
      if (!message) return NextResponse.json({ error: "Mensagem não encontrada" }, { status: 404 });

      await recordMessageFeedback({
        organizationId: tenant.organizationId,
        userId: tenant.userId,
        conversationId: parsed.data.conversationId,
        messageId: parsed.data.messageId,
        sentiment: parsed.data.sentiment,
        excerpt: parsed.data.excerpt ?? message.content,
      });
      return NextResponse.json({ ok: true });
    } catch (error) {
      console.error("Falha ao salvar feedback:", error);
      return NextResponse.json(
        { error: friendlyErrorMessage(error, "Não foi possível salvar seu feedback.") },
        { status: 500 },
      );
    }
  }

  // Enviar mensagem consome IA e grava histórico: exige CHAT_WRITE (viewer não escreve).
  try {
    await requirePermission(tenant.organizationId, tenant.userId, "CHAT_WRITE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const rate = await checkRateLimit(`chat:${tenant.organizationId}:${tenant.userId}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas mensagens em pouco tempo. Aguarde antes de continuar." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const quota = await checkAiQuota(tenant.organizationId);
  if (!quota.allowed) {
    return NextResponse.json(
      {
        error: `Limite do plano atingido: ${quota.limit} usos de IA por mês. Faça upgrade para continuar.`,
        used: quota.used,
        limit: quota.limit,
      },
      { status: 403 },
    );
  }

  try {
    let conversationId = parsed.data.conversationId;
    if (!conversationId) {
      const conversation = await createConversation(
        tenant.organizationId,
        tenant.userId,
        parsed.data.message,
      );
      conversationId = conversation.id;
    } else {
      const existing = await getConversation(tenant.organizationId, conversationId);
      if (!existing) return NextResponse.json({ error: "Conversação não encontrada" }, { status: 404 });
    }

    await appendMessage(tenant.organizationId, conversationId, "USER", parsed.data.message);
    await recordFeedback(tenant.organizationId, tenant.userId, conversationId, parsed.data.message);

    const insight = parsed.data.insightId
      ? await getInsight(tenant.organizationId, parsed.data.insightId)
      : null;
    const insightContextData = insight
      ? (insight.contextJson as Record<string, unknown> | null) ?? {}
      : {};
    const campaignId =
      typeof insightContextData.demoCampaignId === "string"
        ? insightContextData.demoCampaignId
        : insight?.campaignId ?? null;

    const rawContext = await getAnalyticsContext(tenant.organizationId);
    const context = filterContextByCampaign(rawContext, campaignId);
    const drafts = generateInsights(context);

    const insightContext: ChatInsightContext | null = insight
      ? {
          title: insight.title,
          description: insight.description,
          evidence: (insight.evidenceJson ?? {}) as Record<string, unknown>,
          recommendation:
            insight.recommendationJson && typeof insight.recommendationJson === "object"
              ? String((insight.recommendationJson as { text?: string }).text ?? "")
              : "",
          campaignName:
            typeof insightContextData.campaignName === "string"
              ? insightContextData.campaignName
              : context.selectedCampaignName ?? null,
        }
      : null;

    // Teto diário por organização: excedido → fallback determinístico (regras locais).
    const budget = await checkDailyAiBudget(tenant.organizationId);
    const forceRules = !budget.allowed;
    if (!forceRules) {
      await recordAiCost({
        organizationId: tenant.organizationId,
        actorUserId: tenant.userId,
        units: estimateTokens(parsed.data.message + JSON.stringify(insightContext ?? {})),
        entityId: `chat:${conversationId}:${Date.now()}`,
      });
    }

    const answer = streamChatAnswer(context, drafts, parsed.data.message, insightContext, { forceRules });

    const stream = createUIMessageStream({
      onError: () => "Não foi possível concluir a resposta. Tente novamente.",
      execute: async ({ writer }) => {
        writer.write({ type: "text-start", id: "resposta" });
        for await (const delta of answer.chunks) {
          writer.write({ type: "text-delta", id: "resposta", delta });
        }
        writer.write({ type: "text-end", id: "resposta" });

        const finalAnswer = answer.getAnswer();
        const mode = answer.getMode();
        const saved = await appendMessage(tenant.organizationId, conversationId, "ASSISTANT", finalAnswer, {
          mode,
          source: context.source,
          insightId: insight?.id ?? null,
          campaignId: campaignId ?? null,
          insightTypes: drafts.map((item) => item.type),
        });
        await recordUsage({
          organizationId: tenant.organizationId,
          actorUserId: tenant.userId,
          action: "AI_CHAT_MESSAGE",
          entityId: `chat:${conversationId}:${Date.now()}`,
        });

        // Metadados via data part (o protocolo SSE da AI SDK).
        writer.write({
          type: "data-chat-meta",
          id: "meta",
          transient: true,
          data: {
            conversationId,
            messageId: saved.id,
            mode,
            source: context.source,
            label: context.label,
            insightTitle: insight?.title ?? null,
            campaignName: context.selectedCampaignName ?? null,
            budgetLimited: forceRules,
          },
        });
      },
    });

    return createUIMessageStreamResponse({ stream });
  } catch (error) {
    console.error("Falha no chat:", error);
    return NextResponse.json(
      { error: friendlyErrorMessage(error, "Não foi possível responder agora.") },
      { status: 500 },
    );
  }
}

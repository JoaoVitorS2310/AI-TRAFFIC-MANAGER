import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { getPlanLimits } from "@/lib/plans/limits";
import { effectivePlanCode } from "@/server/billing/subscriptions";
import { checkAiQuota, recordUsage } from "@/server/billing/usage";
import { prisma } from "@/server/db/prisma";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { filterContextByCampaign, getAnalyticsContext } from "@/server/services/metrics";
import { generateChatAnswer, type ChatInsightContext } from "@/server/ai/analysis";
import { generateInsights } from "@/server/ai/insights-engine";
import { getInsight } from "@/server/ai/insights-store";
import {
  appendMessage,
  createConversation,
  getConversation,
  listConversations,
  recordFeedback,
} from "@/server/services/chat";

const postSchema = z.object({
  conversationId: z.string().cuid().optional(),
  insightId: z.string().cuid().optional(),
  message: z.string().trim().min(1).max(2000),
});

export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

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
}

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const rate = checkRateLimit(`chat:${tenant.organizationId}:${tenant.userId}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas mensagens em pouco tempo. Aguarde antes de continuar." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const parsed = postSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Mensagem inválida" }, { status: 400 });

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

    const { answer, mode } = await generateChatAnswer(context, drafts, parsed.data.message, insightContext);

    await appendMessage(tenant.organizationId, conversationId, "ASSISTANT", answer, {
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

    return NextResponse.json({
      conversationId,
      answer,
      mode,
      source: context.source,
      label: context.label,
      insightTitle: insight?.title ?? null,
      campaignName: context.selectedCampaignName ?? null,
    });
  } catch (error) {
    console.error("Falha no chat:", error);
    return NextResponse.json({ error: "Não foi possível responder agora." }, { status: 500 });
  }
}

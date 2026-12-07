import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { getAnalyticsContext } from "@/server/services/metrics";
import { generateChatAnswer } from "@/server/ai/analysis";
import { generateInsights } from "@/server/ai/insights-engine";
import {
  appendMessage,
  createConversation,
  getConversation,
  listConversations,
  recordFeedback,
} from "@/server/services/chat";

const postSchema = z.object({
  conversationId: z.string().cuid().optional(),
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

  const conversations = await listConversations(tenant.organizationId, tenant.userId);
  return NextResponse.json({ conversations });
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
  if (!parsed.success) {
    return NextResponse.json({ error: "Mensagem inválida" }, { status: 400 });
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
      if (!existing) {
        return NextResponse.json({ error: "Conversação não encontrada" }, { status: 404 });
      }
    }

    await appendMessage(tenant.organizationId, conversationId, "USER", parsed.data.message);
    await recordFeedback(tenant.organizationId, tenant.userId, conversationId, parsed.data.message);

    const context = await getAnalyticsContext(tenant.organizationId);
    const drafts = generateInsights(context);
    const { answer, mode } = await generateChatAnswer(context, drafts, parsed.data.message);

    await appendMessage(tenant.organizationId, conversationId, "ASSISTANT", answer, {
      mode,
      source: context.source,
      insightTypes: drafts.map((item) => item.type),
    });

    return NextResponse.json({
      conversationId,
      answer,
      mode,
      source: context.source,
      label: context.label,
    });
  } catch (error) {
    console.error("Falha no chat:", error);
    return NextResponse.json({ error: "Não foi possível responder agora." }, { status: 500 });
  }
}

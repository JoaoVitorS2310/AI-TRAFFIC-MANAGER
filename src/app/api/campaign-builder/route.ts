import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { checkAiQuota, recordUsage } from "@/server/billing/usage";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { analyzeAdReferences, campaignConversation, generateVideoScripts, type ChatTurn } from "@/server/ai/campaign-builder";
import {
  checkDailyAiBudget,
  estimateTokens,
  friendlyErrorMessage,
  recordAiCost,
} from "@/server/ai/resilience";

const schema = z.object({
  action: z.enum(["chat", "references", "scripts"]),
  turns: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(30).optional(),
  segment: z.string().trim().max(160).optional(),
  business: z.string().trim().max(160).optional(),
  material: z.string().trim().max(6000).optional(),
});

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const rate = await checkRateLimit(`campaign-builder:${tenant.organizationId}:${tenant.userId}`, 15, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas solicitações em pouco tempo. Aguarde antes de continuar." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

  const quota = await checkAiQuota(tenant.organizationId);
  if (!quota.allowed) {
    return NextResponse.json(
      { error: `Limite do plano atingido: ${quota.limit} usos de IA por mês. Faça upgrade para continuar.` },
      { status: 403 },
    );
  }

  try {
    const { action } = parsed.data;
    const budget = await checkDailyAiBudget(tenant.organizationId);
    const forceRules = !budget.allowed;
    if (!forceRules) {
      await recordAiCost({
        organizationId: tenant.organizationId,
        actorUserId: tenant.userId,
        units: estimateTokens(JSON.stringify(parsed.data)),
        entityId: `campaign-builder:${action}:${Date.now()}`,
      });
    }

    let result: { mode: string; text: string };
    if (action === "chat") {
      result = await campaignConversation((parsed.data.turns ?? []) as ChatTurn[], { forceRules });
    } else if (action === "references") {
      result = await analyzeAdReferences(parsed.data.segment ?? "", parsed.data.material ?? "", { forceRules });
    } else {
      result = await generateVideoScripts(parsed.data.business ?? "", parsed.data.segment ?? "", { forceRules });
    }
    await recordUsage({
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: "AI_CHAT_MESSAGE",
      entityId: `campaign-builder:${action}:${Date.now()}`,
    });
    return NextResponse.json({
      ...result,
      ...(forceRules ? { budget: { limited: true, usedUnits: budget.usedUnits, limitUnits: budget.limitUnits } } : {}),
    });
  } catch (cause) {
    console.error("Falha no construtor de campanha:", cause);
    return NextResponse.json(
      { error: friendlyErrorMessage(cause, "Não foi possível responder agora.") },
      { status: 500 },
    );
  }
}

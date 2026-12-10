import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { analyzeOrganization } from "@/server/ai/analysis";
import { saveInsights } from "@/server/ai/insights-store";
import {
  checkDailyAiBudget,
  estimateTokens,
  friendlyErrorMessage,
  recordAiCost,
} from "@/server/ai/resilience";
import { checkAiQuota, recordUsage } from "@/server/billing/usage";

const schema = z.object({
  campaignId: z.string().max(80).nullable().optional(),
  userMessage: z.string().trim().max(500).optional(),
});

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const rate = await checkRateLimit(`analyze:${tenant.organizationId}:${tenant.userId}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas análises em pouco tempo. Tente novamente em instantes." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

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
    // Teto diário por organização: excedido → regras locais, sem chamada ao modelo.
    const budget = await checkDailyAiBudget(tenant.organizationId);
    const forceRules = !budget.allowed;
    if (!forceRules) {
      await recordAiCost({
        organizationId: tenant.organizationId,
        actorUserId: tenant.userId,
        units: estimateTokens(JSON.stringify(parsed.data)),
        entityId: `analyze:${Date.now()}`,
      });
    }

    const result = await analyzeOrganization(tenant.organizationId, {
      campaignId: parsed.data.campaignId,
      userMessage: parsed.data.userMessage,
      forceRules,
    });
    const saved = await saveInsights(tenant.organizationId, result.insights, {
      campaignId: result.campaignId,
      campaignName: result.campaignName,
      source: result.source,
      label: result.label,
    });
    await recordUsage({
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: "AI_INSIGHT",
      entityId: `insight:${saved}:${Date.now()}`,
    });
    return NextResponse.json({
      ...result,
      saved,
      ...(forceRules
        ? { budget: { limited: true, usedUnits: budget.usedUnits, limitUnits: budget.limitUnits } }
        : {}),
    });
  } catch (error) {
    console.error("Falha na análise:", error);
    return NextResponse.json(
      { error: friendlyErrorMessage(error, "Não foi possível concluir a análise.") },
      { status: 500 },
    );
  }
}

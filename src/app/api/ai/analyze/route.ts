import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { analyzeOrganization } from "@/server/ai/analysis";
import { saveInsights } from "@/server/ai/insights-store";

const schema = z.object({
  campaignId: z.string().max(80).nullable().optional(),
  userMessage: z.string().trim().max(500).optional(),
});

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const rate = checkRateLimit(`analyze:${tenant.organizationId}:${tenant.userId}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas análises em pouco tempo. Tente novamente em instantes." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

  try {
    const result = await analyzeOrganization(tenant.organizationId, {
      campaignId: parsed.data.campaignId,
      userMessage: parsed.data.userMessage,
    });
    const saved = await saveInsights(tenant.organizationId, result.insights, {
      campaignId: result.campaignId,
      campaignName: result.campaignName,
      source: result.source,
      label: result.label,
    });
    return NextResponse.json({ ...result, saved });
  } catch (error) {
    console.error("Falha na análise:", error);
    return NextResponse.json({ error: "Não foi possível concluir a análise." }, { status: 500 });
  }
}

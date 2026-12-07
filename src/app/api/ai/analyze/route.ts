import { NextResponse } from "next/server";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { analyzeOrganization } from "@/server/ai/analysis";
import { saveInsights } from "@/server/ai/insights-store";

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

  try {
    const result = await analyzeOrganization(tenant.organizationId);
    const saved = await saveInsights(tenant.organizationId, result.insights);
    return NextResponse.json({ ...result, saved });
  } catch (error) {
    console.error("Falha na análise:", error);
    return NextResponse.json({ error: "Não foi possível concluir a análise." }, { status: 500 });
  }
}

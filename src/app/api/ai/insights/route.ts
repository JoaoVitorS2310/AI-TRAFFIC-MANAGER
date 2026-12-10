import { NextResponse } from "next/server";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { listInsights } from "@/server/ai/insights-store";
import { friendlyErrorMessage } from "@/server/ai/resilience";

export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    const insights = await listInsights(tenant.organizationId);
    return NextResponse.json({ insights });
  } catch (error) {
    console.error("Falha ao listar insights:", error);
    return NextResponse.json(
      { error: friendlyErrorMessage(error, "Não foi possível carregar os insights.") },
      { status: 500 },
    );
  }
}

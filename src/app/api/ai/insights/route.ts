import { NextResponse } from "next/server";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { listInsights } from "@/server/ai/insights-store";

export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const insights = await listInsights(tenant.organizationId);
  return NextResponse.json({ insights });
}

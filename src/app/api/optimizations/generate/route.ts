import { NextResponse } from "next/server";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { generateProposalsFromInsights } from "@/server/optimizations/proposals";

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "PROPOSAL_APPROVE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const rate = checkRateLimit(`proposals:${tenant.organizationId}`, 10, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Muitas solicitações" }, { status: 429 });

  try {
    const result = await generateProposalsFromInsights(tenant.organizationId);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Falha ao gerar propostas:", error);
    return NextResponse.json({ error: "Não foi possível gerar propostas" }, { status: 500 });
  }
}

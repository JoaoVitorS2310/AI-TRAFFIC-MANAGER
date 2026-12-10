import { NextResponse } from "next/server";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { generateProposalsFromInsights } from "@/server/optimizations/proposals";
import { z } from "zod";

const schema = z.object({ insightId: z.string().cuid().optional() });

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "PROPOSAL_APPROVE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const rate = await checkRateLimit(`proposals:${tenant.organizationId}`, 10, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Muitas solicitações" }, { status: 429 });

  try {
    const parsed = schema.safeParse(await request.json().catch(() => ({})));
    const result = await generateProposalsFromInsights(
      tenant.organizationId,
      parsed.success ? parsed.data.insightId : null,
    );
    return NextResponse.json(result);
  } catch (error) {
    console.error("Falha ao gerar propostas:", error);
    return NextResponse.json({ error: "Não foi possível gerar propostas" }, { status: 500 });
  }
}

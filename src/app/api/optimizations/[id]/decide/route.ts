import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { decideProposal } from "@/server/optimizations/proposals";

const schema = z.object({ decision: z.enum(["APPROVE", "REJECT"]) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "PROPOSAL_APPROVE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Decisão inválida" }, { status: 400 });

  const { id } = await params;
  const result = await decideProposal(tenant.organizationId, id, tenant.userId, parsed.data.decision);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ status: result.status });
}

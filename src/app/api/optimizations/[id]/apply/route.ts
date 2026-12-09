import { NextResponse } from "next/server";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { applyProposal } from "@/server/optimizations/proposals";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "PROPOSAL_APPROVE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const { id } = await params;
  const result = await applyProposal(tenant.organizationId, id, tenant.userId);
  if (result.error) {
    const status =
      result.error.includes("desabilitada") ||
      result.error.includes("permissão") ||
      result.error.includes("Premium")
        ? 403
        : 400;
    return NextResponse.json({ error: result.error }, { status });
  }
  return NextResponse.json({ status: result.status });
}

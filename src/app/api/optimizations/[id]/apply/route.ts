import { NextResponse } from "next/server";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { applyProposal } from "@/server/optimizations/proposals";
import { checkOptimizationQuota, OPTIMIZATION_USAGE_ACTION, recordUsage } from "@/server/billing/usage";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "PROPOSAL_APPROVE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const quota = await checkOptimizationQuota(tenant.organizationId);
  if (!quota.allowed) {
    return NextResponse.json(
      {
        error: `Limite do plano atingido: ${quota.limit} otimização(ões) aplicada(s) por mês. Faça upgrade para continuar.`,
        used: quota.used,
        limit: quota.limit,
      },
      { status: 403 },
    );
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
  await recordUsage({
    organizationId: tenant.organizationId,
    actorUserId: tenant.userId,
    action: OPTIMIZATION_USAGE_ACTION,
    entityId: `optimization:${id}`,
  });
  return NextResponse.json({ status: result.status });
}

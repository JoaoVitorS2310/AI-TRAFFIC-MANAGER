import { NextResponse } from "next/server";
import { apiError } from "@/server/api-errors";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { checkRateLimit } from "@/server/lib/rate-limit";

/** Lista apenas os criativos da organização ativa, sem expor storageKey. */
export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "CAMPAIGN_READ");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const rate = await checkRateLimit(`creatives:list:${tenant.organizationId}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas consultas. Aguarde antes de continuar." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  try {
    const assets = await prisma.creativeAsset.findMany({
      where: { organizationId: tenant.organizationId },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        originalName: true,
        mimeType: true,
        size: true,
        createdAt: true,
      },
    });
    return NextResponse.json({
      assets: assets.map((asset) => ({
        ...asset,
        createdAt: asset.createdAt.toISOString(),
      })),
    });
  } catch (cause) {
    return apiError(cause, "Não foi possível carregar seus criativos.", "CREATIVES_LIST_FAILED");
  }
}

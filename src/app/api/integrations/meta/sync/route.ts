import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { decryptToken } from "@/server/integrations/meta/crypto";
import { getConnectionForOrganization } from "@/server/integrations/meta/oauth";
import { syncAdAccount } from "@/server/integrations/meta/sync";
import { checkRateLimit } from "@/server/lib/rate-limit";

const bodySchema = z.object({
  connectionId: z.string().cuid(),
  metaAccountId: z.string().min(3).max(40),
  days: z.number().int().min(1).max(90).optional(),
});

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "INTEGRATION_CONNECT");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  // Sincronização com a Meta é cara (muitas chamadas externas): janela curta e conservadora.
  const rate = await checkRateLimit(`meta-sync:${tenant.organizationId}`, 5, 5 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas sincronizações em pouco tempo. Aguarde antes de continuar." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

  const connection = await getConnectionForOrganization(tenant.organizationId, parsed.data.connectionId);
  if (!connection) return NextResponse.json({ error: "Conexão não encontrada" }, { status: 404 });
  if (connection.status !== "ACTIVE") {
    return NextResponse.json({ error: "Conexão revogada ou inválida" }, { status: 403 });
  }

  try {
    const accessToken = decryptToken(connection.encryptedAccessToken);
    const result = await syncAdAccount({
      organizationId: tenant.organizationId,
      connectionId: connection.id,
      metaAccountId: parsed.data.metaAccountId,
      accessToken,
      days: parsed.data.days ?? 30,
    });
    return NextResponse.json({ result });
  } catch (error) {
    console.error("Falha na sincronização com a Meta:", error);
    await prisma.auditLog.create({
      data: {
        organizationId: tenant.organizationId,
        actorUserId: tenant.userId,
        action: "META_SYNC_FAILED",
        entityType: "MetaConnection",
        entityId: connection.id,
        success: false,
        error: "Falha ao sincronizar com a Meta API",
      },
    });
    return NextResponse.json({ error: "Não foi possível sincronizar. Verifique a conexão." }, { status: 502 });
  }
}

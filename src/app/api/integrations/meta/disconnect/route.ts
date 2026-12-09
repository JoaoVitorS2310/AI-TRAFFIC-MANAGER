import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";

const schema = z.object({ connectionId: z.string().min(1) });

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "INTEGRATION_CONNECT");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Conexão inválida" }, { status: 400 });

  const connection = await prisma.metaConnection.findFirst({
    where: { id: parsed.data.connectionId, organizationId: tenant.organizationId },
  });
  if (!connection) return NextResponse.json({ error: "Conexão não encontrada" }, { status: 404 });

  await prisma.$transaction([
    prisma.metaConnection.update({
      where: { id: connection.id },
      data: { status: "REVOKED", tokenExpiresAt: new Date() },
    }),
    prisma.auditLog.create({
      data: {
        organizationId: tenant.organizationId,
        actorUserId: tenant.userId,
        action: "META_DISCONNECTED",
        entityType: "MetaConnection",
        entityId: connection.id,
        beforeJson: { status: connection.status },
        afterJson: { status: "REVOKED" },
        success: true,
      },
    }),
  ]);

  return NextResponse.json({ ok: true });
}

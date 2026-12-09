import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { encryptToken } from "@/server/integrations/meta/crypto";
import { inspectToken } from "@/server/integrations/meta/oauth";

const schema = z.object({ token: z.string().trim().min(20).max(4000) });

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "INTEGRATION_CONNECT");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Token inválido" }, { status: 400 });

  try {
    const info = await inspectToken(parsed.data.token);
    const encryptedAccessToken = encryptToken(parsed.data.token);
    const existing = await prisma.metaConnection.findFirst({
      where: { organizationId: tenant.organizationId, status: "ACTIVE" },
    });
    const data = {
      metaUserId: info.metaUserId,
      encryptedAccessToken,
      tokenExpiresAt: info.expiresAt ?? null,
      scopes: info.scopes,
      status: "ACTIVE" as const,
      lastError: null,
    };
    const connection = existing
      ? await prisma.metaConnection.update({ where: { id: existing.id }, data })
      : await prisma.metaConnection.create({ data: { organizationId: tenant.organizationId, ...data } });

    await prisma.auditLog.create({
      data: {
        organizationId: tenant.organizationId,
        actorUserId: tenant.userId,
        action: "META_TOKEN_SAVED",
        entityType: "MetaConnection",
        entityId: connection.id,
        afterJson: { scopes: info.scopes, metaUserId: info.metaUserId },
        success: true,
      },
    });

    return NextResponse.json({ ok: true, scopes: info.scopes });
  } catch (cause) {
    return NextResponse.json({ error: cause instanceof Error ? cause.message : "Não foi possível salvar o token." }, { status: 400 });
  }
}

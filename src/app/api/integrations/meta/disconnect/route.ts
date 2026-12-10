import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { getConnectionForOrganization, revokeConnection } from "@/server/integrations/meta/oauth";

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

  const connection = await getConnectionForOrganization(tenant.organizationId, parsed.data.connectionId);
  if (!connection) return NextResponse.json({ error: "Conexão não encontrada" }, { status: 404 });

  await revokeConnection({
    organizationId: tenant.organizationId,
    connectionId: connection.id,
    actorUserId: tenant.userId,
  });

  return NextResponse.json({ ok: true });
}

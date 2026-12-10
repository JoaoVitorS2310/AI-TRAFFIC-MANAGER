import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { inspectToken, saveActiveConnection } from "@/server/integrations/meta/oauth";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { apiError } from "@/server/api-errors";

const schema = z.object({ token: z.string().trim().min(20).max(4000) });

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "INTEGRATION_CONNECT");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  // Cada tentativa valida o token contra a Meta (serviço externo).
  const rate = await checkRateLimit(`meta-token:${tenant.organizationId}:${tenant.userId}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas. Aguarde antes de continuar." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Token inválido" }, { status: 400 });

  try {
    // Token manual: mesmo caminho do OAuth — validado, cifrado e com no máximo uma conexão ativa.
    const info = await inspectToken(parsed.data.token);
    await saveActiveConnection({
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      metaUserId: info.metaUserId,
      accessToken: parsed.data.token,
      tokenExpiresAt: info.expiresAt ?? null,
      scopes: info.scopes,
      auditAction: "META_TOKEN_SAVED",
    });
    return NextResponse.json({ ok: true, scopes: info.scopes });
  } catch (cause) {
    return apiError(cause, "Não foi possível salvar o token.", "META_TOKEN_ERROR", 400);
  }
}

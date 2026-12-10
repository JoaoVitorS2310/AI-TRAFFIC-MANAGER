import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { assertMetaConfigured } from "@/server/integrations/meta/config";
import { signPayload } from "@/server/integrations/meta/crypto";
import { startOAuthFlow } from "@/server/integrations/meta/oauth";
import { apiError } from "@/server/api-errors";

const COOKIE_NAME = "atm_meta_oauth";

export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "INTEGRATION_CONNECT");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  try {
    assertMetaConfigured();
  } catch (error) {
    return apiError(error, "Integração com a Meta não configurada.", "META_NOT_CONFIGURED", 503);
  }

  const flow = startOAuthFlow();
  const payload = JSON.stringify({
    state: flow.state,
    verifier: flow.verifier,
    organizationId: tenant.organizationId,
    userId: tenant.userId,
    expiresAt: Date.now() + 10 * 60 * 1000,
  });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, signPayload(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/integrations/meta/oauth",
    maxAge: 600,
  });

  return NextResponse.redirect(flow.url);
}

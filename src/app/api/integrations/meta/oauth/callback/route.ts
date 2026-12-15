import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requirePermission } from "@/server/auth/tenant";
import { readSignedPayload } from "@/server/integrations/meta/crypto";
import { hasRequiredScopes } from "@/server/integrations/meta/config";
import { exchangeCodeForToken, inspectToken, saveActiveConnection } from "@/server/integrations/meta/oauth";

type OAuthCookie = {
  state: string;
  verifier: string;
  organizationId: string;
  userId: string;
  expiresAt: number;
};

const COOKIE_NAME = "atm_meta_oauth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const errorParam = url.searchParams.get("error");

  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(COOKIE_NAME)?.value;
  cookieStore.delete(COOKIE_NAME);

  const payload = readSignedPayload<OAuthCookie>(rawCookie);
  if (errorParam || !code || !state || !payload || payload.state !== state || payload.expiresAt < Date.now()) {
    return NextResponse.redirect(new URL("/conta/meta?meta=invalid_callback", url.origin));
  }

  // O cookie assinado prova a origem do fluxo, mas a permissão é reconferida no banco:
  // um usuário removido da organização entre o start e o callback não conecta nada.
  try {
    await requirePermission(payload.organizationId, payload.userId, "INTEGRATION_CONNECT");
  } catch {
    return NextResponse.redirect(new URL("/conta/meta?meta=forbidden", url.origin));
  }

  try {
    const token = await exchangeCodeForToken(code, payload.verifier);
    const info = await inspectToken(token.accessToken);

    if (!hasRequiredScopes(info.scopes)) {
      return NextResponse.redirect(new URL("/conta/meta?meta=missing_scope", url.origin));
    }

    // Revoga a conexão anterior e cria a nova sob lock/advisory; uma única ACTIVE por organização.
    await saveActiveConnection({
      organizationId: payload.organizationId,
      actorUserId: payload.userId,
      metaUserId: info.metaUserId,
      accessToken: token.accessToken,
      tokenExpiresAt: token.expiresAt ?? info.expiresAt,
      scopes: info.scopes,
      auditAction: "META_CONNECT",
    });

    return NextResponse.redirect(new URL("/conta/meta?meta=connected", url.origin));
  } catch (error) {
    console.error("Falha no callback OAuth da Meta:", error);
    return NextResponse.redirect(new URL("/conta/meta?meta=error", url.origin));
  }
}

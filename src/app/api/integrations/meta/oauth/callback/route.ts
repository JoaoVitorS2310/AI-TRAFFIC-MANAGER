import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { readSignedPayload, encryptToken } from "@/server/integrations/meta/crypto";
import { exchangeCodeForToken, inspectToken } from "@/server/integrations/meta/oauth";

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
    return NextResponse.redirect(new URL("/settings?meta=invalid_callback", url.origin));
  }

  try {
    const token = await exchangeCodeForToken(code, payload.verifier);
    const info = await inspectToken(token.accessToken);

    if (!info.scopes.includes("ads_read")) {
      return NextResponse.redirect(new URL("/settings?meta=missing_scope", url.origin));
    }

    await prisma.$transaction([
      prisma.metaConnection.updateMany({
        where: { organizationId: payload.organizationId },
        data: { status: "REVOKED" },
      }),
      prisma.metaConnection.create({
        data: {
          organizationId: payload.organizationId,
          metaUserId: info.metaUserId,
          encryptedAccessToken: encryptToken(token.accessToken),
          encryptedRefreshToken: null,
          tokenExpiresAt: token.expiresAt ?? info.expiresAt,
          scopes: info.scopes,
          status: "ACTIVE",
        },
      }),
      prisma.auditLog.create({
        data: {
          organizationId: payload.organizationId,
          actorUserId: payload.userId,
          action: "META_CONNECT",
          entityType: "MetaConnection",
          success: true,
          afterJson: { metaUserId: info.metaUserId, scopes: info.scopes },
        },
      }),
    ]);

    return NextResponse.redirect(new URL("/settings?meta=connected", url.origin));
  } catch (error) {
    console.error("Falha no callback OAuth da Meta:", error);
    return NextResponse.redirect(new URL("/settings?meta=error", url.origin));
  }
}

import { NextResponse } from "next/server";
import { auth } from "@/server/auth/auth";
import { prisma } from "@/server/db/prisma";
import { DEMO_EMAIL, DEMO_PASSWORD, ensureDemoAccount } from "@/server/auth/demo";
import { getServerEnv } from "@/lib/env";

export async function POST(request: Request) {
  const env = getServerEnv();
  // Habilitado explicitamente por DEV_MAIL_FALLBACK=true (demonstrações/endpoint público).
  if (env.DEV_MAIL_FALLBACK !== "true") {
    return NextResponse.json({ error: "Conta demo indisponível neste ambiente" }, { status: 403 });
  }

  const organizationId = await ensureDemoAccount();
  const signIn = await auth.api.signInEmail({
    body: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
    headers: request.headers,
    returnHeaders: true,
  });

  const setCookies = signIn.headers.getSetCookie?.() ?? [];
  const cookieHeader = setCookies.map((cookie) => cookie.split(";")[0]).join("; ");
  const sessionHeaders = new Headers(request.headers);
  sessionHeaders.set("cookie", cookieHeader);

  const session = await auth.api.getSession({ headers: sessionHeaders });
  if (session) {
    await prisma.session.update({
      where: { token: session.session.token },
      data: { activeOrganizationId: organizationId },
    });
  }

  const response = NextResponse.json({ ok: true });
  for (const cookie of setCookies) response.headers.append("set-cookie", cookie);
  return response;
}

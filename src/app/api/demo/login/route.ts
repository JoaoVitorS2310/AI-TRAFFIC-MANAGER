import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { apiError } from "@/server/api-errors";
import { auth } from "@/server/auth/auth";
import { DEMO_EMAIL, DEMO_PASSWORD, ensureDemoAccount } from "@/server/auth/demo";
import { prisma } from "@/server/db/prisma";
import { checkRateLimit, clientIpFrom } from "@/server/lib/rate-limit";

export async function POST(request: Request) {
  const env = getServerEnv();
  // Flag explícita, desacoplada do fallback de e-mail, e nunca em produção.
  if (
    env.DEMO_LOGIN_ENABLED !== "true" ||
    (env.NODE_ENV === "production" && env.DEMO_LOGIN_ALLOW_PRODUCTION !== "true")
  ) {
    return NextResponse.json({ error: "Conta demo indisponível neste ambiente" }, { status: 403 });
  }

  const rate = await checkRateLimit(`demo-login:${clientIpFrom(request)}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas. Aguarde antes de continuar." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  try {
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
    for (const cookie of setCookies) {
      // O cookie de cache da sessão foi emitido ANTES de gravarmos a
      // organização ativa. Se ele for devolvido, o painel lê um retrato velho
      // (sem organização) e cai no onboarding. Descartamos o retrato e
      // deixamos a próxima leitura acontecer no banco.
      if (cookie.startsWith("better-auth.session_data=")) continue;
      response.headers.append("set-cookie", cookie);
    }
    response.headers.append(
      "set-cookie",
      "better-auth.session_data=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax",
    );
    return response;
  } catch (cause) {
    return apiError(cause, "Não foi possível entrar na conta demo.", "DEMO_LOGIN_FAILED");
  }
}

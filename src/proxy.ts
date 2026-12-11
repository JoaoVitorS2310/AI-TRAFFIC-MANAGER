import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/server/auth/auth";

/**
 * DECISÃO DE ROTEAMENTO (item 13):
 * O proxy cobre TODAS as rotas privadas por lista explícita abaixo. Rotas públicas
 * (/, /chat, /login, /cadastro, /recuperar-senha, /redefinir-senha, /ajuda/*,
 * /pagamento, /regularizar) e /api/** ficam fora do cheque de sessão.
 *
 * requireTenant()/requirePermission() continuam em cada página/layout como defesa
 * em profundidade — o proxy só faz o cheque rápido de sessão.
 *
 * Além disso, o proxy gera um nonce por requisição e aplica a CSP (item 5).
 * Sem script inline próprio: o nonce é usado automaticamente pelos scripts do Next.
 */
const PRIVATE_PATHS = [
  "/dashboard",
  "/central",
  "/campanha",
  "/analytics",
  "/ai",
  "/chat/assistente",
  "/optimizations",
  "/reports",
  "/settings",
  "/boas-vindas",
  "/convite",
];

function isPrivate(pathname: string) {
  return PRIVATE_PATHS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV !== "production";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // React/Framer Motion aplicam estilos inline dinâmicos. Mantemos style-src sem
    // nonce (um nonce aqui ignoraria 'unsafe-inline' e quebraria a interface).
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https:",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  // O Next.js só aplica o nonce nos próprios scripts se ele estiver no header CSP
  // da REQUISIÇÃO (docs: app/guides/content-security-policy.md). Só na resposta
  // o navegador bloquearia os scripts inline do app em produção.
  requestHeaders.set("Content-Security-Policy", csp);

  if (isPrivate(pathname)) {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      const url = new URL("/login", request.url);
      url.searchParams.set("callbackUrl", pathname + request.nextUrl.search);
      return NextResponse.redirect(url);
    }
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    "/((?!api/|_next/|favicon.ico|icon.svg|apple-icon|opengraph-image|robots.txt|sitemap.xml|manifest.webmanifest|.*\\..*).*)",
  ],
};

import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/server/auth/auth";

/**
 * Next.js 16 (proxy): valida a sessão no servidor antes de renderizar rotas privadas.
 * A checagem definitiva de organização e permissão acontece em requireTenant()/requirePermission().
 */
export async function proxy(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("callbackUrl", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/campaigns/:path*",
    "/ai/:path*",
    "/chat/:path*",
    "/optimizations/:path*",
    "/reports/:path*",
    "/settings/:path*",
    "/boas-vindas/:path*",
    "/convite/:path*",
  ],
};

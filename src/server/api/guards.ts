import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { prisma } from "@/server/db/prisma";
import { checkRateLimit, type RateLimitOptions } from "@/server/lib/rate-limit";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import type { Permission } from "@/server/auth/permissions";

type Tenant = NonNullable<Awaited<ReturnType<typeof getTenantFromRequest>>>;

export type GuardedTenant = Tenant;

const UNAUTHENTICATED = () =>
  NextResponse.json({ error: "Não autenticado" }, { status: 401, headers: { "Cache-Control": "no-store" } });

const FORBIDDEN = () =>
  NextResponse.json({ error: "Permissão insuficiente" }, { status: 403, headers: { "Cache-Control": "no-store" } });

/**
 * Porta de entrada única das rotas novas: sessão + membership + permissão.
 * Nunca confia em organizationId enviado pelo cliente.
 */
export async function guardTenant(
  request: Request,
  permission: Permission,
): Promise<{ tenant: GuardedTenant } | { response: NextResponse }> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    const foreign = rejectForeignOrigin(request);
    if (foreign) return { response: foreign };
  }

  const tenant = await getTenantFromRequest(request);
  if (!tenant) return { response: UNAUTHENTICATED() };

  try {
    await requirePermission(tenant.organizationId, tenant.userId, permission);
  } catch {
    return { response: FORBIDDEN() };
  }

  return { tenant };
}

export function isGuardFailure(
  result: { tenant: GuardedTenant } | { response: NextResponse },
): result is { response: NextResponse } {
  return "response" in result;
}

/** Limite por organização/usuário. Fail-closed por padrão em mutações. */
export async function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  options?: RateLimitOptions,
): Promise<NextResponse | null> {
  const rate = await checkRateLimit(key, limit, windowMs, options);
  if (rate.allowed) return null;
  return NextResponse.json(
    { error: "Muitas solicitações em pouco tempo. Aguarde antes de continuar." },
    {
      status: 429,
      headers: {
        "Retry-After": String(rate.retryAfterSeconds),
        "Cache-Control": "no-store",
      },
    },
  );
}

/** Exige Origin/Referer compatível em mutações bancárias (defesa CSRF). */
export function rejectForeignOrigin(request: Request): NextResponse | null {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  if (!origin && !referer) return null;

  const raw = origin ?? referer!;
  let candidate: string;
  try {
    candidate = new URL(raw).origin;
  } catch {
    return NextResponse.json({ error: "Origem inválida" }, { status: 403 });
  }

  const env = getServerEnv();
  const allowed = [env.BETTER_AUTH_URL, env.NEXT_PUBLIC_APP_URL]
    .map((value) => {
      try {
        return new URL(value).origin;
      } catch {
        return null;
      }
    })
    .filter((value): value is string => Boolean(value));

  if (allowed.includes(candidate)) return null;
  return NextResponse.json({ error: "Origem não autorizada" }, { status: 403 });
}

/** Registro de auditoria sem dado sensível (nunca inclui tokens, QR ou stacks). */
export async function writeAudit(params: {
  organizationId: string;
  actorUserId: string;
  action: string;
  entityType: string;
  entityId?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  success?: boolean;
  error?: string;
}) {
  await prisma.auditLog.create({
    data: {
      organizationId: params.organizationId,
      actorUserId: params.actorUserId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      beforeJson: params.before as never,
      afterJson: params.after as never,
      success: params.success ?? true,
      error: params.error ?? null,
    },
  });
}

/** Frases de confirmação são exatas: nunca aceitar variações criadas pelo cliente. */
export function confirmationMatches(value: string | undefined, phrase: string) {
  return typeof value === "string" && value.trim() === phrase;
}

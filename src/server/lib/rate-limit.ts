/**
 * Limite de requisições com backend compartilhado (Prisma / RateLimitCounter).
 *
 * A origem da verdade é o banco: o incremento é atômico (updateMany condicional
 * dentro de uma transação), então múltiplas instâncias não conseguem ignorar o
 * limite. Um pequeno espelho local existe apenas por compatibilidade com as rotas
 * síncronas antigas (que chamam `checkRateLimit` sem `await`) e como fallback
 * quando o banco está indisponível.
 */
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { getServerEnv } from "@/lib/env";
import { prisma } from "@/server/db/prisma";

export type RateLimitDecision = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  /** Início (epoch ms) da janela fixa atual — usado para sincronizar o espelho local. */
  windowStart: number;
  /** true quando a decisão veio do fallback (banco indisponível). */
  degraded?: boolean;
};

export type RateLimitMode = "fail-closed" | "fail-open";

export type RateLimitOptions = {
  /** Padrão: fail-closed (auth e IA). Leitura não sensível pode optar por fail-open. */
  mode?: RateLimitMode;
  /** Bloqueios repetidos aumentam o Retry-After exponencialmente (backoff progressivo). */
  backoff?: boolean;
};

export type RateLimitHandle = RateLimitDecision & PromiseLike<RateLimitDecision>;

type LocalBucket = { count: number; windowStart: number };

/** Espelho/fallback de processo único. Nunca é a origem da verdade. */
const fallbackBuckets = new Map<string, LocalBucket>();

const RETRY_WHEN_DB_FAILS_SECONDS = 60;
/** Chaves com mais de 24h são lixo (nenhuma janela da aplicação é tão longa). */
const STALE_AFTER_MS = 24 * 60 * 60 * 1000;

let lastPruneAt = 0;

export function fixedWindowStart(now: number, windowMs: number) {
  return Math.floor(now / Math.max(1, windowMs)) * Math.max(1, windowMs);
}

function fallbackDecision(limit: number, mode: RateLimitMode, windowStart: number): RateLimitDecision {
  if (mode === "fail-open") {
    return { allowed: true, remaining: limit, retryAfterSeconds: 0, windowStart, degraded: true };
  }
  return {
    allowed: false,
    remaining: 0,
    retryAfterSeconds: RETRY_WHEN_DB_FAILS_SECONDS,
    windowStart,
    degraded: true,
  };
}

/** Espelho síncrono: mantém as chamadas legadas funcionando sem await. */
function localPreview(key: string, limit: number, windowMs: number): RateLimitDecision {
  const now = Date.now();
  const windowStart = fixedWindowStart(now, windowMs);
  const current = fallbackBuckets.get(key);
  if (!current || current.windowStart < windowStart) {
    fallbackBuckets.set(key, { count: 1, windowStart });
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSeconds: 0, windowStart };
  }
  if (current.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000)),
      windowStart,
    };
  }
  const count = current.count + 1;
  fallbackBuckets.set(key, { count, windowStart });
  return { allowed: true, remaining: Math.max(0, limit - count), retryAfterSeconds: 0, windowStart };
}

function syncMirror(key: string, decision: RateLimitDecision, limit: number) {
  const used = Math.min(limit, Math.max(1, limit - decision.remaining));
  const current = fallbackBuckets.get(key);
  if (current && current.windowStart === decision.windowStart) {
    fallbackBuckets.set(key, { count: Math.max(current.count, used), windowStart: decision.windowStart });
  } else {
    fallbackBuckets.set(key, { count: used, windowStart: decision.windowStart });
  }
}

/** Remove contadores órfãos. Chamada com baixa probabilidade para não custar uma query por requisição. */
export async function pruneExpiredRateLimitCounters(now = Date.now()) {
  const cutoff = new Date(now - STALE_AFTER_MS);
  await prisma.rateLimitCounter.deleteMany({ where: { windowStart: { lt: cutoff } } });
}

function maybePrune(now: number) {
  if (now - lastPruneAt < 60_000 || Math.random() > 0.02) return;
  lastPruneAt = now;
  void pruneExpiredRateLimitCounters(now).catch(() => undefined);
}

/**
 * Incremento atômico no banco compartilhado. `mode = fail-closed` é o padrão:
 * se o banco falhar, a requisição sensível é negada.
 */
export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  options: RateLimitOptions = {},
): Promise<RateLimitDecision> {
  const mode = options.mode ?? "fail-closed";
  const now = Date.now();
  const windowStart = fixedWindowStart(now, windowMs);
  maybePrune(now);

  try {
    // INSERT ... ON CONFLICT é atômico e evita o problema do P2002 dentro de
    // transação interativa: no Postgres, um erro aborta a transação inteira.
    const start = new Date(windowStart);
    const rows = await prisma.$queryRaw<Array<{ count: number; windowStart: Date }>>`
      INSERT INTO "RateLimitCounter" ("key", "windowStart", "count", "updatedAt")
      VALUES (${key}, ${start}, 1, NOW())
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE
          WHEN "RateLimitCounter"."windowStart" < ${start} THEN 1
          WHEN "RateLimitCounter"."count" < ${limit} THEN "RateLimitCounter"."count" + 1
          ELSE "RateLimitCounter"."count"
        END,
        "windowStart" = CASE
          WHEN "RateLimitCounter"."windowStart" < ${start} THEN ${start}
          ELSE "RateLimitCounter"."windowStart"
        END,
        "updatedAt" = NOW()
      RETURNING "count", "windowStart"
    `;
    const count = Number(rows[0]?.count ?? limit + 1);
    const currentWindowStart = rows[0]?.windowStart?.getTime?.() ?? windowStart;
    const allowed = count <= limit;
    const baseSeconds = Math.max(1, Math.ceil((currentWindowStart + windowMs - now) / 1000));
    const over = Math.max(0, count - limit + 1);
    const factor = options.backoff ? 2 ** Math.min(over, 5) : 1;
    return {
      allowed,
      remaining: Math.max(0, limit - count),
      retryAfterSeconds: allowed ? 0 : baseSeconds * factor,
      windowStart: currentWindowStart,
    };
  } catch (cause) {
    console.error("[rate-limit] falha no backend compartilhado:", cause);
    // Não sobrescreve o espelho local: ele continua sendo o fallback.
    return fallbackDecision(limit, mode, windowStart);
  }
}

/**
 * Interface única usada pelas rotas.
 *
 * - `await checkRateLimit(...)` → decisão autoritativa do banco (use nas rotas novas).
 * - `checkRateLimit(...).allowed` → decisão imediata do espelho local, mantendo
 *   compatibilidade com rotas antigas que não usam `await`.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  options: RateLimitOptions = {},
): RateLimitHandle {
  const preview = localPreview(key, limit, windowMs);
  const authoritative = consumeRateLimit(key, limit, windowMs, options).then((decision) => {
    // Decisões degradadas não sobrescrevem o espelho: ele é justamente o fallback.
    if (!decision.degraded && (decision.allowed || options.mode !== "fail-open")) {
      syncMirror(key, decision, limit);
    }
    return decision;
  });
  // Evita unhandled rejection mesmo quando a rota antiga não faz await.
  void authoritative.catch(() => undefined);

  return {
    allowed: preview.allowed,
    remaining: preview.remaining,
    retryAfterSeconds: preview.retryAfterSeconds,
    windowStart: preview.windowStart,
    then(onFulfilled, onRejected) {
      return authoritative.then(onFulfilled, onRejected);
    },
  };
}

/** Chave estável e sem vazar o e-mail em texto para brute-force de login/cadastro/recuperação. */
export function authAttemptKey(action: "sign-in" | "sign-up" | "request-password-reset", ip: string, email: string) {
  const emailHash = createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 16);
  return `auth:${action}:${ip}:${emailHash}`;
}

export function clientIpFrom(request: Request): string {
  // Regra: confiar em X-Forwarded-For SOMENTE quando há proxies explicitamente
  // configurados. Sem configuração, headers do cliente são desperdiçáveis e o
  // bucket cai em "unknown" — ainda limitado por hash de e-mail nas rotas de auth.
  const configured = getServerEnv()
    .TRUSTED_PROXIES.split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (configured.length === 0) return "unknown";

  const forwarded = request.headers.get("x-forwarded-for");
  if (!forwarded) return "unknown";

  const chain = forwarded
    .split(",")
    .map((value) => value.trim().replace(/^"|"$/g, ""))
    .filter(Boolean);
  for (let index = chain.length - 1; index >= 0; index -= 1) {
    const candidate = chain[index]!;
    if (isTrustedProxy(candidate, configured)) continue;
    if (isIP(candidate)) return candidate.slice(0, 64);
  }
  return "unknown";
}

function isTrustedProxy(candidate: string, configured: string[]): boolean {
  const ip = candidate.replace(/^\[|\]$/g, "");
  if (!isIP(ip)) return false;
  return configured.some((entry) => {
    if (entry === ip) return true;
    if (!entry.includes("/")) return false;
    const [base, prefixRaw] = entry.split("/");
    const prefix = Number(prefixRaw);
    if (!base || !Number.isFinite(prefix)) return false;
    if (isIP(base) !== isIP(ip)) return false;
    if (isIP(base) === 4) {
      const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
      return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
    }
    // IPv6: compara os primeiros hextets (suficiente para listas curtas de proxies).
    const head = (value: string) => expandIPv6(value).slice(0, Math.min(8, Math.ceil(prefix / 4))).join(":");
    return head(ip) === head(base);
  });
}

function ipv4ToInt(value: string): number {
  return value.split(".").reduce((acc, part) => ((acc << 8) | Number(part)) >>> 0, 0);
}

function expandIPv6(value: string): string[] {
  const halves = value.replace(/^\[|\]$/g, "").split("::");
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves[1] ? halves[1].split(":") : [];
  const missing = Math.max(0, 8 - left.length - right.length);
  return [...left, ...Array(missing).fill("0"), ...right].map((part) => part.padStart(4, "0"));
}

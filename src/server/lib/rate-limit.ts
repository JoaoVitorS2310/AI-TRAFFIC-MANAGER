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
import { Prisma } from "@/generated/prisma/client";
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

function isUniqueViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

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
    return await prisma.$transaction(async (tx) => {
      // 1) Primeira requisição da janela: cria a linha. Concorrência gera P2002;
      //    nesse caso seguimos para o incremento condicional abaixo.
      try {
        await tx.rateLimitCounter.create({ data: { key, windowStart: new Date(windowStart), count: 1 } });
        return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0, windowStart };
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;
      }

      // 2) Claim atômico: updateMany só incrementa se ainda há espaço na janela atual.
      const claimed = await tx.rateLimitCounter.updateMany({
        where: { key, windowStart: new Date(windowStart), count: { lt: limit } },
        data: { count: { increment: 1 } },
      });
      if (claimed.count === 1) {
        const row = await tx.rateLimitCounter.findUnique({
          where: { key },
          select: { count: true },
        });
        return {
          allowed: true,
          remaining: Math.max(0, limit - (row?.count ?? limit)),
          retryAfterSeconds: 0,
          windowStart,
        };
      }

      // 3) Janela expirada: zera o contador de forma atômica.
      const reset = await tx.rateLimitCounter.updateMany({
        where: { key, windowStart: { lt: new Date(windowStart) } },
        data: { windowStart: new Date(windowStart), count: 1 },
      });
      if (reset.count === 1) {
        return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0, windowStart };
      }

      // 4) Limite atingido. Backoff progressivo multiplica o Retry-After.
      const row = await tx.rateLimitCounter.findUnique({
        where: { key },
        select: { count: true, windowStart: true },
      });
      const currentWindowStart = row?.windowStart.getTime() ?? windowStart;
      const baseSeconds = Math.max(1, Math.ceil((currentWindowStart + windowMs - now) / 1000));
      const over = Math.max(0, (row?.count ?? limit) - limit + 1);
      const factor = options.backoff ? 2 ** Math.min(over, 5) : 1;
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: baseSeconds * factor,
        windowStart: currentWindowStart,
      };
    });
  } catch {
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

export function clientIpFrom(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim().slice(0, 64);
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("cf-connecting-ip") ??
    "unknown"
  ).slice(0, 64);
}

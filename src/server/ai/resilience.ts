import { getPlanLimits } from "@/lib/plans/limits";
import { effectivePlanCode } from "@/server/billing/subscriptions";
import { prisma } from "@/server/db/prisma";

/**
 * Utilitários compartilhados por chamadas de IA e integrações externas.
 *
 * As variáveis abaixo são lidas diretamente de process.env (em vez de env.ts)
 * porque env.ts é de responsabilidade de outro agente. Todas têm valor padrão
 * seguro: o sistema continua funcionando sem configurá-las.
 */

const AI_COST_ACTION = "AI_COST_ESTIMATE";

export type ExternalService = "meta" | "ai";

/** Erro tipado de serviço externo: sempre carrega uma mensagem segura para o usuário. */
export class ExternalServiceError extends Error {
  readonly service: ExternalService;
  readonly status?: number;
  readonly code: string;
  readonly retryAfterMs?: number;
  readonly friendlyMessage: string;

  constructor(
    message: string,
    options: {
      service: ExternalService;
      status?: number;
      code?: string;
      retryAfterMs?: number;
      friendlyMessage?: string;
      cause?: unknown;
    },
  ) {
    super(message, options.cause ? { cause: options.cause } : undefined);
    this.name = "ExternalServiceError";
    this.service = options.service;
    this.status = options.status;
    this.code = options.code ?? (options.status ? `HTTP_${options.status}` : "SERVICE_ERROR");
    this.retryAfterMs = options.retryAfterMs;
    this.friendlyMessage =
      options.friendlyMessage ??
      (options.service === "meta"
        ? "A Meta está temporariamente indisponível. Tente novamente em instantes."
        : "O assistente está temporariamente indisponível. Tente novamente em instantes.");
  }
}

function envNumber(name: string, fallback: number, min: number, max: number) {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

export function aiRequestTimeoutMs() {
  return envNumber("AI_REQUEST_TIMEOUT_MS", 20_000, 1_000, 120_000);
}

export function metaRequestTimeoutMs() {
  return envNumber("META_REQUEST_TIMEOUT_MS", 15_000, 1_000, 120_000);
}

export function aiMaxOutputTokens() {
  return envNumber("AI_MAX_OUTPUT_TOKENS", 700, 100, 8_000);
}

export function aiMaxRetries() {
  return envNumber("AI_MAX_RETRIES", 1, 0, 3);
}

export function aiEstimatedTokensPerRequest() {
  return envNumber("AI_ESTIMATED_TOKENS_PER_REQUEST", 4_000, 100, 100_000);
}

export function metaMaxRetries() {
  return envNumber("META_MAX_RETRIES", 2, 0, 4);
}

export function metaRetryBaseDelayMs() {
  return envNumber("META_RETRY_BASE_DELAY_MS", 500, 50, 10_000);
}

/** AbortSignal.timeout configurável, criado por chamada (não reutilizável). */
export function createAiAbortSignal() {
  return AbortSignal.timeout(aiRequestTimeoutMs());
}

export function createMetaAbortSignal() {
  return AbortSignal.timeout(metaRequestTimeoutMs());
}

/** Configuração repassada às funções generateText/generateObject/streamText da AI SDK. */
export function aiCallSettings() {
  return {
    abortSignal: createAiAbortSignal(),
    maxRetries: aiMaxRetries(),
    maxOutputTokens: aiMaxOutputTokens(),
  };
}

/** Só 429 e 5xx são transitórios; 4xx (exceto 429) e erros de parse não são. */
export function isRetryableStatus(status?: number) {
  return status === 429 || (status !== undefined && status >= 500 && status < 600);
}

type RetryableError = Error & { status?: number; retryAfterMs?: number; code?: string };

export function retryableStatusOf(error: unknown): number | undefined {
  if (error instanceof ExternalServiceError) return error.status;
  if (error instanceof Error) {
    const status = (error as RetryableError).status;
    if (typeof status === "number") return status;
    const statusCode = (error as unknown as { statusCode?: unknown }).statusCode;
    if (typeof statusCode === "number") return statusCode;
  }
  return undefined;
}

function retryDelayMs(error: unknown, attempt: number, baseDelayMs: number) {
  const retryAfter = error instanceof ExternalServiceError ? error.retryAfterMs : undefined;
  if (retryAfter && retryAfter > 0) return Math.min(retryAfter, 30_000);
  return baseDelayMs * 2 ** attempt;
}

/**
 * Backoff exponencial apenas para 429/5xx. Usado em GET (idempotente) e em
 * chamadas de leitura da Meta. POST de escrita não passa por aqui.
 */
export async function retryTransient<T>(
  operation: (attempt: number) => Promise<T>,
  options: {
    maxRetries?: number;
    baseDelayMs?: number;
    service?: ExternalService;
  } = {},
): Promise<T> {
  const maxRetries = options.maxRetries ?? metaMaxRetries();
  const baseDelayMs = options.baseDelayMs ?? metaRetryBaseDelayMs();

  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation(attempt);
    } catch (error) {
      const status = retryableStatusOf(error);
      if (attempt >= maxRetries || !isRetryableStatus(status)) throw error;
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs(error, attempt, baseDelayMs)));
    }
  }
}

/** Mensagem amigável para erros tipados, sem vazar detalhes de provedores. */
export function friendlyErrorMessage(
  error: unknown,
  fallback = "Não foi possível concluir agora. Tente novamente em instantes.",
) {
  if (error instanceof ExternalServiceError) return error.friendlyMessage;
  if (error instanceof Error && error.message) return fallback;
  return fallback;
}

function startOfUtcDay() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function costUnitsFromJson(value: unknown) {
  if (!value || typeof value !== "object") return 0;
  const units = (value as { costUnits?: unknown }).costUnits;
  return typeof units === "number" && Number.isFinite(units) && units > 0 ? units : 0;
}

/** Teto diário derivado da cota mensal do plano, em unidades estimadas de tokens. */
export function dailyLimitUnitsFor(monthlyRequests: number | null, tokensPerRequest = aiEstimatedTokensPerRequest()) {
  if (monthlyRequests === null) return null;
  return Math.max(1, Math.ceil((monthlyRequests * tokensPerRequest) / 30));
}

export async function checkDailyAiBudget(organizationId: string) {
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    select: { planCode: true, status: true, currentPeriodEnd: true },
  });
  const plan = getPlanLimits(effectivePlanCode(subscription));
  const limitUnits = dailyLimitUnitsFor(plan.maxAiRequestsPerMonth);
  if (limitUnits === null) return { allowed: true, usedUnits: 0, limitUnits: null };

  const entries = await prisma.auditLog.findMany({
    where: { organizationId, action: AI_COST_ACTION, createdAt: { gte: startOfUtcDay() } },
    select: { afterJson: true },
    take: 10_000,
  });
  const usedUnits = entries.reduce((total, entry) => total + costUnitsFromJson(entry.afterJson), 0);
  return { allowed: usedUnits < limitUnits, usedUnits, limitUnits };
}

/** Contabiliza o custo estimado no AuditLog — sem tocar em billing/usage.ts. */
export async function recordAiCost(params: {
  organizationId: string;
  actorUserId: string;
  units: number;
  entityId: string;
  provider?: string;
}) {
  await prisma.auditLog.create({
    data: {
      organizationId: params.organizationId,
      actorUserId: params.actorUserId,
      action: AI_COST_ACTION,
      entityType: "AiCost",
      entityId: params.entityId,
      afterJson: {
        costUnits: Math.max(1, Math.round(params.units)),
        provider: params.provider ?? "estimated",
        estimated: true,
      },
    },
  });
}

/** Estimativa grosseira de tokens (4 caracteres ≈ 1 token) para o teto diário. */
export function estimateTokens(text: string) {
  return Math.max(1, Math.ceil(text.length / 4));
}

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

/**
 * Resposta de erro segura para APIs: o detalhe técnico fica no log do servidor
 * com um correlation id; o cliente recebe apenas uma mensagem curta em pt-BR.
 */
export function apiError(
  cause: unknown,
  fallbackPtBr: string,
  code = "INTERNAL_ERROR",
  status = 500,
) {
  const correlationId = randomUUID();
  const detail =
    cause instanceof Error
      ? { name: cause.name, message: cause.message, stack: cause.stack?.slice(0, 2000) }
      : { value: safeStringify(cause) };

  console.error(
    `[api-error] correlation=${correlationId} code=${code} status=${status}`,
    detail,
  );

  return NextResponse.json(
    { error: fallbackPtBr, code, correlationId },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

/** Mensagens de validação que podemos devolver sem expor detalhes do gateway. */
const SAFE_GATEWAY_PATTERNS = [
  /CEP/i,
  /CPF|CNPJ/i,
  /cartão|card/i,
  /assinatura|subscription/i,
  /parcela|installment/i,
  /senha|password/i,
];

export function gatewayError(cause: unknown, fallbackPtBr: string) {
  const message = cause instanceof Error ? cause.message.trim() : "";
  if (message.length > 0 && message.length <= 140 && SAFE_GATEWAY_PATTERNS.some((pattern) => pattern.test(message))) {
    return NextResponse.json({ error: message, code: "GATEWAY_VALIDATION" }, { status: 400 });
  }
  return apiError(cause, fallbackPtBr, "GATEWAY_ERROR", 400);
}

function safeStringify(value: unknown) {
  try {
    return JSON.stringify(value)?.slice(0, 2000) ?? String(value);
  } catch {
    return String(value).slice(0, 2000);
  }
}

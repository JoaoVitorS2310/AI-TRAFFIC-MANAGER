import { describe, expect, it } from "vitest";
import {
  aiCallSettings,
  aiMaxOutputTokens,
  dailyLimitUnitsFor,
  estimateTokens,
  ExternalServiceError,
  friendlyErrorMessage,
  isRetryableStatus,
  metaRequestTimeoutMs,
  retryTransient,
} from "@/server/ai/resilience";

describe("resiliência de chamadas externas", () => {
  it("erro tipado carrega mensagem amigável", () => {
    const error = new ExternalServiceError("HTTP 503", { service: "meta", status: 503 });
    expect(error.status).toBe(503);
    expect(error.code).toBe("HTTP_503");
    expect(friendlyErrorMessage(error)).toContain("temporariamente indisponível");

    const custom = new ExternalServiceError("falha", {
      service: "ai",
      friendlyMessage: "Assistente fora do ar.",
    });
    expect(friendlyErrorMessage(custom)).toBe("Assistente fora do ar.");
    expect(friendlyErrorMessage(new Error("segredo interno"))).not.toContain("segredo interno");
  });

  it("somente 429 e 5xx são transitórios", () => {
    expect(isRetryableStatus(429)).toBe(true);
    expect(isRetryableStatus(500)).toBe(true);
    expect(isRetryableStatus(503)).toBe(true);
    expect(isRetryableStatus(400)).toBe(false);
    expect(isRetryableStatus(401)).toBe(false);
    expect(isRetryableStatus(undefined)).toBe(false);
  });

  it("repete leitura em 429 e para após o sucesso", async () => {
    let attempts = 0;
    const value = await retryTransient(
      async () => {
        attempts += 1;
        if (attempts === 1) {
          throw new ExternalServiceError("429", { service: "meta", status: 429, retryAfterMs: 1 });
        }
        return "ok";
      },
      { maxRetries: 2, baseDelayMs: 1 },
    );
    expect(value).toBe("ok");
    expect(attempts).toBe(2);
  });

  it("não repete erro 4xx que não seja 429", async () => {
    let attempts = 0;
    await expect(
      retryTransient(
        async () => {
          attempts += 1;
          throw new ExternalServiceError("401", { service: "meta", status: 401 });
        },
        { maxRetries: 2, baseDelayMs: 1 },
      ),
    ).rejects.toBeInstanceOf(ExternalServiceError);
    expect(attempts).toBe(1);
  });

  it("configura timeout, limite de tokens e retries por ambiente", () => {
    const settings = aiCallSettings();
    expect(settings.abortSignal).toBeInstanceOf(AbortSignal);
    expect(settings.maxOutputTokens).toBeGreaterThan(0);
    expect(settings.maxRetries).toBeGreaterThanOrEqual(0);
    expect(aiMaxOutputTokens()).toBeGreaterThanOrEqual(100);
    expect(metaRequestTimeoutMs()).toBeGreaterThanOrEqual(1000);
  });

  it("deriva o teto diário do plano e estima tokens", () => {
    expect(dailyLimitUnitsFor(null)).toBeNull();
    expect(dailyLimitUnitsFor(30, 100)).toBe(100);
    expect(dailyLimitUnitsFor(5, 1000)).toBe(Math.ceil((5 * 1000) / 30));
    expect(estimateTokens("1234")).toBe(1);
    expect(estimateTokens("12345")).toBe(2);
  });
});

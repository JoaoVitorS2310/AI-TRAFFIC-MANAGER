import { afterEach, describe, expect, it, vi } from "vitest";
import { apiError, gatewayError } from "@/server/api-errors";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("apiError - padrões de resposta", () => {
  it("usa status 500, código INTERNAL_ERROR e sem cache por padrão", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = apiError(new Error("falha interna"), "Não foi possível concluir.");

    expect(response.status).toBe(500);
    expect(response.headers.get("Cache-Control")).toBe("no-store");

    const body = await response.json();
    expect(body.error).toBe("Não foi possível concluir.");
    expect(body.code).toBe("INTERNAL_ERROR");
    expect(body.correlationId).toMatch(/^[0-9a-f-]{36}$/);
    expect(log).toHaveBeenCalledOnce();
  });
});

describe("gatewayError - validação de pagamento", () => {
  it("repassa mensagem segura do gateway dentro do limite", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = gatewayError(new Error("CPF inválido para o titular"), "Falha no pagamento.");

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body).toEqual({ error: "CPF inválido para o titular", code: "GATEWAY_VALIDATION" });
    expect(log).not.toHaveBeenCalled();
  });

  it("esconde mensagem técnica sem padrão seguro", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = gatewayError(
      new Error("ECONNRESET ao chamar api.stripe.com"),
      "Não foi possível processar o pagamento.",
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Não foi possível processar o pagamento.");
    expect(body.code).toBe("GATEWAY_ERROR");
    expect(body.correlationId).toMatch(/^[0-9a-f-]{36}$/);
    expect(JSON.stringify(body)).not.toContain("ECONNRESET");
    expect(log).toHaveBeenCalledOnce();
  });

  it("não repassa mensagem segura acima de 140 caracteres", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const longMessage = `CPF ${"9".repeat(140)}`;
    const response = gatewayError(new Error(longMessage), "Falha na validação.");

    const body = await response.json();
    expect(body.error).toBe("Falha na validação.");
    expect(body.code).toBe("GATEWAY_ERROR");
  });

  it("usa fallback quando a causa não é um Error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = gatewayError({ detail: "stack interno" }, "Falha no pagamento.");

    const body = await response.json();
    expect(body.error).toBe("Falha no pagamento.");
    expect(body.code).toBe("GATEWAY_ERROR");
    expect(JSON.stringify(body)).not.toContain("stack interno");
  });
});

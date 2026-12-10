import { describe, expect, it, vi } from "vitest";
import { apiError } from "@/server/api-errors";

describe("respostas de erro de API", () => {
  it("esconde o detalhe técnico e devolve mensagem curta em pt-BR", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = apiError(
      new Error("ERRO_INTERNO: senha=123 DATABASE_URL=postgres://user:pass@host"),
      "Não foi possível concluir. Tente novamente.",
      "TEST_FAILED",
      400,
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Não foi possível concluir. Tente novamente.");
    expect(body.code).toBe("TEST_FAILED");
    expect(body.correlationId).toMatch(/^[0-9a-f-]{36}$/);
    expect(JSON.stringify(body)).not.toContain("DATABASE_URL");
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.stringify(log.mock.calls[0])).toContain("DATABASE_URL");
    log.mockRestore();
  });
});

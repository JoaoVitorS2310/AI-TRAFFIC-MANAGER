import { describe, expect, it } from "vitest";

/**
 * Smoke test opcional: rode o servidor e defina E2E_BASE_URL para executar.
 * Ex.: E2E_BASE_URL=http://localhost:3000 npm test
 */
const baseUrl = process.env.E2E_BASE_URL;

describe.skipIf(!baseUrl)("smoke HTTP", () => {
  it("health responde", async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    expect(response.status).toBe(200);
    expect((await response.json()).status).toBe("ok");
  });

  it("rotas privadas redirecionam visitantes anônimos", async () => {
    const response = await fetch(`${baseUrl}/dashboard`, { redirect: "manual" });
    expect([307, 308]).toContain(response.status);
    expect(response.headers.get("location")).toContain("/login");
  });

  it("rotas de API privadas respondem 401 sem sessão", async () => {
    const response = await fetch(`${baseUrl}/api/ai/insights`);
    expect(response.status).toBe(401);
  });

  it("envia cabeçalhos de segurança", async () => {
    const response = await fetch(`${baseUrl}/`);
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
  });
});

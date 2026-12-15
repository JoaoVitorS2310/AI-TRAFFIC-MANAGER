import { describe, expect, it } from "vitest";
import { authAttemptKey, clientIpFrom } from "@/server/lib/rate-limit";

describe("clientIpFrom", () => {
  it("ignora X-Forwarded-For quando nenhum proxy é confiável", () => {
    const request = new Request("http://localhost/login", {
      headers: {
        "x-forwarded-for": "203.0.113.10, 198.51.100.20",
        "x-real-ip": "192.0.2.99",
        "cf-connecting-ip": "192.0.2.100",
      },
    });
    expect(clientIpFrom(request)).toBe("unknown");
  });

  it("gera chaves estáveis por ação+ip+hash do e-mail, sem expor o e-mail", () => {
    const key = authAttemptKey("sign-in", "unknown", " Pessoa@Exemplo.com ");
    expect(key).toContain("sign-in");
    expect(key).toContain("unknown");
    expect(key).not.toContain("pessoa@exemplo.com");
    expect(key).not.toContain("Pessoa@Exemplo.com");
    expect(authAttemptKey("sign-in", "unknown", "pessoa@exemplo.com")).toBe(key);
  });
});

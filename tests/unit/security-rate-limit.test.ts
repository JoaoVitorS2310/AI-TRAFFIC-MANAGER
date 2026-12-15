import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/db/prisma", () => ({
  prisma: {
    $transaction: async () => {
      throw new Error("banco indisponível");
    },
    rateLimitCounter: { deleteMany: async () => ({ count: 0 }) },
  },
}));

import {
  authAttemptKey,
  checkRateLimit,
  clientIpFrom,
  consumeRateLimit,
  fixedWindowStart,
} from "@/server/lib/rate-limit";

describe("rate limiter compartilhado", () => {
  it("alinha janelas fixas", () => {
    expect(fixedWindowStart(65_000, 60_000)).toBe(60_000);
    expect(fixedWindowStart(119_999, 60_000)).toBe(60_000);
    expect(fixedWindowStart(120_000, 60_000)).toBe(120_000);
  });

  it("não expõe o e-mail na chave de força bruta", () => {
    const a = authAttemptKey("sign-in", "10.0.0.1", "joao@example.com");
    const b = authAttemptKey("sign-in", "10.0.0.1", "joao@example.com".toUpperCase());
    expect(a).toBe(b);
    expect(a).not.toContain("example.com");
    expect(authAttemptKey("sign-in", "10.0.0.2", "joao@example.com")).not.toBe(a);
  });

  it("não confia em X-Forwarded-For sem proxies configurados", () => {
    expect(clientIpFrom(new Request("http://localhost", { headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } }))).toBe("unknown");
    expect(clientIpFrom(new Request("http://localhost"))).toBe("unknown");
  });

  it("falha fechado por padrão e aberto quando explicitamente solicitado", async () => {
    const closed = await consumeRateLimit("security-test-closed", 2, 60_000);
    expect(closed.allowed).toBe(false);
    expect(closed.degraded).toBe(true);
    expect(closed.retryAfterSeconds).toBeGreaterThan(0);

    const open = await consumeRateLimit("security-test-open", 2, 60_000, { mode: "fail-open" });
    expect(open.allowed).toBe(true);
    expect(open.degraded).toBe(true);
  });

  it("mantém a interface síncrona legada e permite await", async () => {
    const handle = checkRateLimit("security-test-handle", 3, 60_000);
    expect(typeof handle.allowed).toBe("boolean");
    const decision = await handle;
    expect(typeof decision.allowed).toBe("boolean");
  });
});

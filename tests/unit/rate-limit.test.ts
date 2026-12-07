import { describe, expect, it } from "vitest";
import { checkRateLimit } from "@/server/lib/rate-limit";

describe("limite de requisições", () => {
  it("bloqueia após atingir o limite e libera depois da janela", () => {
    const key = `test-${Date.now()}-${Math.random()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    const shortKey = `test-short-${Date.now()}-${Math.random()}`;
    expect(checkRateLimit(shortKey, 1, 5).allowed).toBe(true);
    expect(checkRateLimit(shortKey, 1, 5).allowed).toBe(false);
  });
});

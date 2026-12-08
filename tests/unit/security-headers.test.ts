import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

describe("cabeçalhos de segurança", () => {
  it("aplica proteções básicas em todas as rotas", async () => {
    const rules = await nextConfig.headers?.();
    expect(rules).toBeDefined();
    const headers = rules![0].headers as Array<{ key: string; value: string }>;
    const keys = headers.map((header) => header.key);

    expect(keys).toContain("X-Content-Type-Options");
    expect(keys).toContain("Referrer-Policy");
    expect(keys).toContain("X-Frame-Options");
    expect(keys).toContain("Permissions-Policy");
  });
});

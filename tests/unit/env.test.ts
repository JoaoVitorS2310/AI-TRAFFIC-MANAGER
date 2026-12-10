import { afterEach, describe, expect, it, vi } from "vitest";

const originalEnv = { ...process.env };

function setEnv(values: Record<string, string | undefined>) {
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

async function loadEnvModule() {
  vi.resetModules();
  return import("@/lib/env");
}

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnv)) delete process.env[key];
  }
  for (const [key, value] of Object.entries(originalEnv)) {
    process.env[key] = value;
  }
  vi.resetModules();
});

describe("getServerEnv - defaults", () => {
  it("usa defaults seguros quando variáveis opcionais estão ausentes", async () => {
    setEnv({
      PAYMENT_PROVIDER: undefined,
      ASAAS_ENV: undefined,
      AI_PROVIDER: undefined,
      NODE_ENV: undefined,
      AI_MAX_RETRIES: undefined,
      META_MAX_RETRIES: undefined,
      OPTIMIZATION_EXECUTION_ENABLED: undefined,
      NEXT_PUBLIC_APP_URL: undefined,
      AI_TIMEOUT_MS: undefined,
    });
    const { getServerEnv } = await loadEnvModule();
    const env = getServerEnv();

    expect(env.PAYMENT_PROVIDER).toBe("stripe");
    expect(env.ASAAS_ENV).toBe("sandbox");
    expect(env.AI_PROVIDER).toBe("google");
    expect(env.NODE_ENV).toBe("development");
    expect(env.AI_MAX_RETRIES).toBe(1);
    expect(env.META_MAX_RETRIES).toBe(2);
    expect(env.OPTIMIZATION_EXECUTION_ENABLED).toBe("false");
    expect(env.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
    expect(env.AI_TIMEOUT_MS).toBe(20000);
  });

  it("converte variáveis numéricas de string", async () => {
    setEnv({ AI_MAX_RETRIES: "0", META_TIMEOUT_MS: "1234" });
    const { getServerEnv } = await loadEnvModule();
    const env = getServerEnv();

    expect(env.AI_MAX_RETRIES).toBe(0);
    expect(env.META_TIMEOUT_MS).toBe(1234);
  });
});

describe("getServerEnv - validação", () => {
  it("rejeita DATABASE_URL inválida", async () => {
    setEnv({ DATABASE_URL: "não-é-uma-url" });
    const { getServerEnv } = await loadEnvModule();

    expect(() => getServerEnv()).toThrow(/DATABASE_URL/);
  });

  it("rejeita segredo de autenticação com menos de 32 caracteres", async () => {
    setEnv({ BETTER_AUTH_SECRET: "x".repeat(31) });
    const { getServerEnv } = await loadEnvModule();

    expect(() => getServerEnv()).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("aceita segredo de autenticação com exatamente 32 caracteres", async () => {
    const secret = "x".repeat(32);
    setEnv({ BETTER_AUTH_SECRET: secret });
    const { getServerEnv } = await loadEnvModule();

    expect(getServerEnv().BETTER_AUTH_SECRET).toBe(secret);
  });

  it("rejeita NODE_ENV desconhecido", async () => {
    setEnv({ NODE_ENV: "staging" });
    const { getServerEnv } = await loadEnvModule();

    expect(() => getServerEnv()).toThrow(/NODE_ENV/);
  });

  it("rejeita timeouts e limites não positivos", async () => {
    setEnv({ AI_TIMEOUT_MS: "0" });
    const first = await loadEnvModule();
    expect(() => first.getServerEnv()).toThrow(/AI_TIMEOUT_MS/);

    setEnv({ AI_TIMEOUT_MS: "20000", META_MAX_RETRIES: "-1" });
    const second = await loadEnvModule();
    expect(() => second.getServerEnv()).toThrow(/META_MAX_RETRIES/);
  });

  it("reaproveita a configuração validada em cache", async () => {
    setEnv({ AI_TIMEOUT_MS: "1111" });
    const { getServerEnv } = await loadEnvModule();
    const first = getServerEnv();

    setEnv({ AI_TIMEOUT_MS: "2222" });
    const second = getServerEnv();

    expect(second).toBe(first);
    expect(second.AI_TIMEOUT_MS).toBe(1111);
  });
});

describe("requireEnv", () => {
  it("falha quando a credencial obrigatória está vazia", async () => {
    setEnv({ STRIPE_SECRET_KEY: "" });
    const { requireEnv } = await loadEnvModule();

    expect(() => requireEnv("STRIPE_SECRET_KEY")).toThrow(/STRIPE_SECRET_KEY/);
  });

  it("devolve a credencial quando configurada", async () => {
    setEnv({ STRIPE_SECRET_KEY: "sk_test_123" });
    const { requireEnv } = await loadEnvModule();

    expect(requireEnv("STRIPE_SECRET_KEY")).toBe("sk_test_123");
  });
});

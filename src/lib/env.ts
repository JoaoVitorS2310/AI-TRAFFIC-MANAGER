import { z } from "zod";

/**
 * Validação preguiçosa: o build não deve quebrar por variáveis de serviços
 * que só serão usados em etapas futuras. Cada módulo chama getServerEnv()
 * somente quando precisa realmente da configuração.
 */
const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  /** Proxies confiáveis (IPs ou CIDRs, separados por vírgula) autorizados a definir X-Forwarded-For. */
  TRUSTED_PROXIES: z.string().default(""),
  META_APP_ID: z.string().default(""),
  META_APP_SECRET: z.string().default(""),
  META_OAUTH_REDIRECT_URI: z.string().default(""),
  META_WEBHOOK_VERIFY_TOKEN: z.string().default(""),
  TOKEN_ENCRYPTION_KEY: z.string().default(""),
  // WhatsApp Cloud: envio de código de verificação (somente após opt-in explícito).
  WHATSAPP_CLOUD_ACCESS_TOKEN: z.string().default(""),
  WHATSAPP_PHONE_NUMBER_ID: z.string().default(""),
  /** Nome do template aprovado pela Meta que contém o código de verificação. */
  WHATSAPP_VERIFY_TEMPLATE_NAME: z.string().default(""),
  // Stripe: cobrança real das assinaturas mensais.
  /** Provedor ativo: stripe ou pagarme. */
  PAYMENT_PROVIDER: z.enum(["stripe", "pagarme", "mercadopago", "asaas"]).default("stripe"),
  ASAAS_API_KEY: z.string().default(""),
  /** sandbox (padrão, para testar) ou production */
  ASAAS_ENV: z.enum(["sandbox", "production"]).default("sandbox"),
  ASAAS_WEBHOOK_TOKEN: z.string().default(""),
  /** Usado para validar o header x-signature do Mercado Pago (HMAC-SHA256 do manifesto). */
  MP_WEBHOOK_SECRET: z.string().default(""),
  MP_ACCESS_TOKEN: z.string().default(""),
  MP_PUBLIC_KEY: z.string().default(""),
  PAGARME_SECRET_KEY: z.string().default(""),
  PAGARME_PUBLIC_KEY: z.string().default(""),
  PAGARME_WEBHOOK_SECRET: z.string().default(""),
  STRIPE_SECRET_KEY: z.string().default(""),
  STRIPE_WEBHOOK_SECRET: z.string().default(""),
  /** Chave pública (pk_test_/pk_live_) usada apenas no navegador para o checkout incorporado. */
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().default(""),
  // Provedor de IA. Gemini tem nível gratuito (cotas); OpenAI exige chave paga.
  AI_PROVIDER: z.enum(["google", "openai", "muse"]).default("google"),
  GEMINI_API_KEY: z.string().default(""),
  GEMINI_MODEL: z.string().default("gemini-3.5-flash-lite"),
  OPENAI_API_KEY: z.string().default(""),
  AI_MODEL: z.string().default("gpt-4o-mini"),
  /** Meta Model API (Muse). Chave apenas no servidor; nunca expor ao cliente. */
  MUSE_API_KEY: z.string().default(""),
  MUSE_MODEL: z.string().default("muse-spark-1.3"),
  MUSE_BASE_URL: z.string().url().default("https://api.meta.ai/v1"),
  CRON_SECRET: z.string().default(""),
  // Nunca execute alterações reais sem aprovação da Meta para ads_management e opted-in do usuário.
  OPTIMIZATION_EXECUTION_ENABLED: z.enum(["true", "false"]).default("false"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  /** URL canônica usada em metadata, robots e sitemap (sem barra final). */
  NEXT_PUBLIC_SITE_URL: z.string().url().default("https://aitrafficmanager.com.br"),
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.string().default("587"),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  EMAIL_FROM: z.string().default(""),
  // Somente para staging/testes locais rodando com NODE_ENV=production.
  DEV_MAIL_FALLBACK: z.enum(["true", "false"]).default("false"),
  /** Login demo público: desligado por padrão e nunca permitido em production. */
  DEMO_LOGIN_ENABLED: z.enum(["true", "false"]).default("false"),
  /** Exceção explícita para testes locais rodando `npm start` (NODE_ENV=production). */
  DEMO_LOGIN_ALLOW_PRODUCTION: z.enum(["true", "false"]).default("false"),
  /** Limites de integrações externas. */
  AI_DAILY_COST_LIMIT_CENTS: z.coerce.number().int().positive().default(200),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(20000),
  META_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
  AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(20000),
  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().positive().default(700),
  AI_MAX_RETRIES: z.coerce.number().int().nonnegative().default(1),
  AI_ESTIMATED_TOKENS_PER_REQUEST: z.coerce.number().int().positive().default(4000),
  META_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
  META_MAX_RETRIES: z.coerce.number().int().nonnegative().default(2),
  META_RETRY_BASE_DELAY_MS: z.coerce.number().int().positive().default(500),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cached) return cached;

  const result = serverEnvSchema.safeParse(process.env);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
    throw new Error(`Configuração de ambiente inválida:\n${issues.join("\n")}`);
  }

  cached = result.data;
  return cached;
}

/** Chamado por módulos que exigem uma credencial específica. */
export function requireEnv<K extends keyof ServerEnv>(key: K): ServerEnv[K] {
  const value = getServerEnv()[key];
  if (!value) throw new Error(`Variável de ambiente obrigatória não configurada: ${key}`);
  return value;
}

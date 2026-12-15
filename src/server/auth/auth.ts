import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { organization } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { getServerEnv } from "@/lib/env";
import { getPlanLimits } from "@/lib/plans/limits";
import { effectivePlanCode } from "@/server/billing/subscriptions";
import { prisma } from "@/server/db/prisma";
import {
  authAttemptKey,
  clientIpFrom,
  consumeRateLimit,
} from "@/server/lib/rate-limit";
import { sendMail } from "./mailer";

/**
 * Config resumida do env, memoizada. Evita `const env = getServerEnv()` no topo:
 * módulos que apenas importam `auth` não precisam revalidar o ambiente.
 */
type AuthEnv = {
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  NEXT_PUBLIC_APP_URL: string;
};

let cachedAuthEnv: AuthEnv | null = null;

function getAuthEnv(): AuthEnv {
  if (!cachedAuthEnv) {
    const env = getServerEnv();
    cachedAuthEnv = {
      BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET,
      BETTER_AUTH_URL: env.BETTER_AUTH_URL,
      NEXT_PUBLIC_APP_URL: env.NEXT_PUBLIC_APP_URL,
    };
  }
  return cachedAuthEnv;
}

export const MIN_PASSWORD_LENGTH = 8;
export const RECOMMENDED_PASSWORD_LENGTH = 12;
export const PASSWORD_POLICY_MESSAGE =
  "Use pelo menos 8 caracteres (recomendamos 12 ou mais).";

/** Política explícita: mínimo 8, recomendado 12. */
export function passwordPolicyError(password: unknown): string | null {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return PASSWORD_POLICY_MESSAGE;
  }
  if (password.length > 128) return "A senha deve ter no máximo 128 caracteres.";
  return null;
}

function hookIp(ctx: { request?: Request; headers?: Headers }) {
  if (ctx.request) return clientIpFrom(ctx.request);
  const forwarded = ctx.headers?.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim().slice(0, 64);
  return (ctx.headers?.get("x-real-ip") ?? "unknown").slice(0, 64);
}

const AUTH_BRUTE_FORCE_PATHS = {
  "/sign-in/email": "sign-in",
  "/sign-up/email": "sign-up",
  "/request-password-reset": "request-password-reset",
} as const;

type BruteForceAction = (typeof AUTH_BRUTE_FORCE_PATHS)[keyof typeof AUTH_BRUTE_FORCE_PATHS];

/** Mesma chave usada pelo hook e pela rota catch-all, para que reforços não criem buckets distintos. */
export function bruteForceKey(action: BruteForceAction, ip: string, email: string) {
  return authAttemptKey(action, ip, email);
}

const authEnv = getAuthEnv();
const appUrl = authEnv.NEXT_PUBLIC_APP_URL || authEnv.BETTER_AUTH_URL;

export const auth = betterAuth({
  appName: "Shark Flow",
  secret: authEnv.BETTER_AUTH_SECRET,
  baseURL: authEnv.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  advanced: {
    database: { joins: true },
    ipAddress: {
      trustedProxies: getServerEnv()
        .TRUSTED_PROXIES.split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    },
  },
  session: {
    // Cache de sessão curto: reduz leitura ao banco sem deixar revogação "pendurada".
    cookieCache: { enabled: true, maxAge: 60 },
  },
  rateLimit: {
    enabled: true,
    window: 10,
    max: 100,
    // Backend compartilhado: a mesma origem da verdade das rotas da aplicação.
    customStorage: {
      async consume(key, rule) {
        const decision = await consumeRateLimit(key, rule.max, rule.window * 1000);
        return { allowed: decision.allowed, retryAfter: decision.retryAfterSeconds || null };
      },
    },
    customRules: {
      // Login/cadastro/recuperação também têm limite por IP + e-mail no hook `before`.
      "/sign-in/email": { window: 60, max: 20 },
      "/sign-up/email": { window: 60, max: 10 },
      "/request-password-reset": { window: 60, max: 10 },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const path = ctx.path ?? "";

      const action = (AUTH_BRUTE_FORCE_PATHS as Record<string, BruteForceAction>)[path];
      if (action) {
        const email = typeof ctx.body?.email === "string" ? ctx.body.email : "desconhecido";
        const decision = await consumeRateLimit(
          bruteForceKey(action, hookIp(ctx), email),
          5,
          15 * 60 * 1000,
          { backoff: true },
        );
        if (!decision.allowed) {
          throw new APIError("TOO_MANY_REQUESTS", {
            message: "Muitas tentativas. Aguarde alguns instantes antes de continuar.",
          });
        }
      }

      const password =
        path === "/sign-up/email"
          ? ctx.body?.password
          : path === "/reset-password"
            ? ctx.body?.newPassword
            : path === "/change-password" || path === "/set-password"
              ? ctx.body?.newPassword
              : undefined;
      if (password !== undefined) {
        const error = passwordPolicyError(password);
        if (error) throw new APIError("BAD_REQUEST", { message: error });
      }
    }),
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
    maxPasswordLength: 128,
    // Login permanece aberto; a verificação é exigida para criar/aceitar organização (hooks abaixo).
    requireEmailVerification: false,
    sendResetPassword: async ({ user, url, token }) => {
      await sendMail({
        to: user.email,
        subject: "Redefinição de senha — Shark Flow",
        text: `Recebemos um pedido para redefinir sua senha.\n\nAbra este link: ${url}\n\nToken: ${token}\n\nSe não foi você, ignore este e-mail.`,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url, token }) => {
      await sendMail({
        to: user.email,
        subject: "Confirme seu e-mail — Shark Flow",
        text: `Confirme seu e-mail para convites e segurança da conta.\n\nLink: ${url}\n\nToken: ${token}`,
      });
    },
  },
  plugins: [
    organization({
      allowUserToCreateOrganization: true,
      requireEmailVerificationOnInvitation: true,
      organizationHooks: {
        beforeCreateOrganization: async ({ user }) => {
          if (!user.emailVerified) {
            throw new APIError("FORBIDDEN", {
              message: "Confirme seu e-mail antes de criar uma organização.",
            });
          }
        },
        beforeAcceptInvitation: async ({ user }) => {
          if (!user.emailVerified) {
            throw new APIError("FORBIDDEN", {
              message: "Confirme seu e-mail antes de aceitar um convite.",
            });
          }
        },
        beforeCreateInvitation: async ({ organization: org }) => {
          const subscription = await prisma.subscription.findUnique({
            where: { organizationId: org.id },
          });
          const limits = getPlanLimits(effectivePlanCode(subscription));
          const [members, pending] = await Promise.all([
            prisma.member.count({ where: { organizationId: org.id } }),
            prisma.invitation.count({
              where: { organizationId: org.id, status: "pending" },
            }),
          ]);
          if (members + pending >= limits.maxUsers) {
            throw new APIError("BAD_REQUEST", {
              message: `Limite de ${limits.maxUsers} usuário(s) do plano atingido`,
            });
          }
        },
      },
      sendInvitationEmail: async ({ email, inviter, organization: org, id }) => {
        await sendMail({
          to: email,
          subject: `Convite para ${org.name} — Shark Flow`,
          text: `${inviter.user.name} convidou você para ${org.name}.\n\nAceite o convite: ${appUrl}/convite/${id}\n\nVocê precisa estar autenticado e com o e-mail verificado.`,
        });
      },
    }),
    // TODO: TOTP opcional para owner/admin exigiria colunas/table `twoFactor` no schema
    // (fora da propriedade deste módulo). Habilitar quando o schema for estendido.
    // nextCookies deve ser o último plugin: aplica Set-Cookie em Server Actions.
    nextCookies(),
  ],
});

export type Auth = typeof auth;

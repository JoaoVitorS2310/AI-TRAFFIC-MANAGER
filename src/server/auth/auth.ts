import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { organization } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { getServerEnv } from "@/lib/env";
import { getPlanLimits } from "@/lib/plans/limits";
import { effectivePlanCode } from "@/server/billing/subscriptions";
import { prisma } from "@/server/db/prisma";
import { sendMail } from "./mailer";

const env = getServerEnv();

const appUrl = env.NEXT_PUBLIC_APP_URL || env.BETTER_AUTH_URL;

export const auth = betterAuth({
  appName: "AI Traffic Manager",
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  advanced: {
    database: { joins: true },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: false,
    sendResetPassword: async ({ user, url, token }) => {
      await sendMail({
        to: user.email,
        subject: "Redefinição de senha — AI Traffic Manager",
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
        subject: "Confirme seu e-mail — AI Traffic Manager",
        text: `Confirme seu e-mail para convites e segurança da conta.\n\nLink: ${url}\n\nToken: ${token}`,
      });
    },
  },
  plugins: [
    organization({
      allowUserToCreateOrganization: true,
      requireEmailVerificationOnInvitation: true,
      organizationHooks: {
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
          subject: `Convite para ${org.name} — AI Traffic Manager`,
          text: `${inviter.user.name} convidou você para ${org.name}.\n\nAceite o convite: ${appUrl}/convite/${id}\n\nVocê precisa estar autenticado e com o e-mail verificado.`,
        });
      },
    }),
    // nextCookies deve ser o último plugin: aplica Set-Cookie em Server Actions.
    nextCookies(),
  ],
});

export type Auth = typeof auth;

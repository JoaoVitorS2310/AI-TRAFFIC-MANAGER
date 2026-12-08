import { hashPassword } from "better-auth/crypto";
import { prisma } from "@/server/db/prisma";

export const DEMO_EMAIL = "demo@atm.local";
export const DEMO_PASSWORD = "Demo@12345";
const DEMO_SLUG = "clinica-demonstracao";

/** Conta de desenvolvimento: nunca disponível quando NODE_ENV=production. */
export async function ensureDemoAccount() {
  let user = await prisma.user.findUnique({
    where: { email: DEMO_EMAIL },
    select: { id: true },
  });

  // Corrige conta legada criada com accountId = e-mail (better-auth exige o id do usuário).
  const legacy = await prisma.account.findMany({
    where: { userId: user?.id ?? "", providerId: "credential" },
    select: { id: true, accountId: true },
  });
  const existingUserId = user?.id;
  if (existingUserId && legacy.some((account) => account.accountId !== existingUserId)) {
    await prisma.account.deleteMany({ where: { id: { in: legacy.map((account) => account.id) } } });
  }

  if (!user) {
    user = await prisma.user.create({
      data: {
        name: "Usuário Demonstração",
        email: DEMO_EMAIL,
        emailVerified: true,
      },
      select: { id: true },
    });
  }

  const credential = await prisma.account.findFirst({
    where: { userId: user.id, providerId: "credential" },
    select: { id: true },
  });
  if (!credential) {
    await prisma.account.create({
      data: {
        userId: user.id,
        providerId: "credential",
        accountId: user.id,
        password: await hashPassword(DEMO_PASSWORD),
      },
    });
  }

  let organization = await prisma.organization.findUnique({
    where: { slug: DEMO_SLUG },
    select: { id: true },
  });
  if (!organization) {
    organization = await prisma.organization.create({
      data: { name: "Clínica Demonstração", slug: DEMO_SLUG },
      select: { id: true },
    });
  }

  await prisma.member.upsert({
    where: { organizationId_userId: { organizationId: organization.id, userId: user.id } },
    create: { organizationId: organization.id, userId: user.id, role: "owner" },
    update: { role: "owner" },
  });
  await prisma.subscription.upsert({
    where: { organizationId: organization.id },
    create: { organizationId: organization.id, planCode: "BASIC", status: "ACTIVE" },
    update: {},
  });

  return organization.id;
}

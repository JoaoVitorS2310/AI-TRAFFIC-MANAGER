import { afterAll, beforeAll, describe, expect, it } from "vitest";

const testUrl =
  process.env.TEST_DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/ai_traffic_manager_test?schema=public";

// Atribuído antes do import dinâmico para que o PrismaClient use o banco de teste.
process.env.DATABASE_URL = testUrl;

const { prisma } = await import("@/server/db/prisma");
const { getMembership, requirePermission } = await import("@/server/auth/tenant");

describe("isolamento multi-tenant no banco", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  let user: { id: string };
  let orgA: { id: string };
  let orgB: { id: string };

  beforeAll(async () => {
    user = await prisma.user.create({
      data: { name: "Usuário Teste", email: `tenant-${suffix}@example.com`, emailVerified: true },
      select: { id: true },
    });
    orgA = await prisma.organization.create({
      data: { name: "Org A", slug: `org-a-${suffix}` },
      select: { id: true },
    });
    orgB = await prisma.organization.create({
      data: { name: "Org B", slug: `org-b-${suffix}` },
      select: { id: true },
    });
    await prisma.member.create({
      data: { organizationId: orgA.id, userId: user.id, role: "member" },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: user.id } });
    await prisma.organization.deleteMany({ where: { id: { in: [orgA.id, orgB.id] } } });
    await prisma.$disconnect();
  });

  it("nega acesso a uma organização da qual o usuário não é membro", async () => {
    expect(await getMembership(orgB.id, user.id)).toBeNull();
    await expect(requirePermission(orgB.id, user.id, "CAMPAIGN_READ")).rejects.toThrow(
      /Acesso negado/,
    );
  });

  it("nega ação sensível a member, mesmo na própria organização", async () => {
    expect(await getMembership(orgA.id, user.id)).not.toBeNull();
    await expect(requirePermission(orgA.id, user.id, "MEMBER_INVITE")).rejects.toThrow(
      /Acesso negado/,
    );
  });

  it("permite leitura de campanhas ao member da própria organização", async () => {
    await expect(requirePermission(orgA.id, user.id, "CAMPAIGN_READ")).resolves.toBe("member");
  });
});

import { afterAll, beforeAll, describe, expect, it } from "vitest";

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const { prisma } = await import("@/server/db/prisma");
const { runRetention } = await import("@/app/api/cron/retention/route");

const NOW = new Date("2026-12-10T12:00:00.000Z");
const DAY = 86_400_000;

describe("job de retenção LGPD", () => {
  let basicOrgId: string;
  let premiumOrgId: string;
  let basicUserId: string;

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: { name: "Usuario Retencao", email: `retencao-${suffix}@example.com`, emailVerified: true },
      select: { id: true },
    });
    basicUserId = user.id;

    const basic = await prisma.organization.create({
      data: { name: "Org Basic", slug: `org-basic-${suffix}` },
      select: { id: true },
    });
    const premium = await prisma.organization.create({
      data: { name: "Org Premium", slug: `org-premium-${suffix}` },
      select: { id: true },
    });
    basicOrgId = basic.id;
    premiumOrgId = premium.id;

    await prisma.subscription.createMany({
      data: [
        { organizationId: basicOrgId, planCode: "BASIC", status: "ACTIVE" },
        { organizationId: premiumOrgId, planCode: "PREMIUM", status: "ACTIVE" },
      ],
    });

    for (const [organizationId, ageDays] of [
      [basicOrgId, 30],
      [basicOrgId, 2],
      [premiumOrgId, 30],
    ] as const) {
      const conversation = await prisma.chatConversation.create({
        data: {
          organizationId,
          userId: basicUserId,
          title: "Conversa",
          createdAt: new Date(NOW.getTime() - ageDays * DAY),
          updatedAt: new Date(NOW.getTime() - ageDays * DAY),
        },
      });
      await prisma.chatMessage.create({
        data: {
          organizationId,
          conversationId: conversation.id,
          role: "USER",
          content: "mensagem",
          createdAt: new Date(NOW.getTime() - ageDays * DAY),
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        organizationId: basicOrgId,
        action: "TESTE_RETENCAO",
        entityType: "Test",
        createdAt: new Date(NOW.getTime() - 366 * DAY),
      },
    });
  });

  afterAll(async () => {
    await prisma.organization.deleteMany({ where: { id: { in: [basicOrgId, premiumOrgId] } } });
    await prisma.user.deleteMany({ where: { id: basicUserId } });
    await prisma.$disconnect();
  });

  it("apaga mensagens fora da janela do plano, preserva Premium e limpa auditoria antiga", async () => {
    const summary = await runRetention(NOW);
    expect(summary.chatMessagesDeleted).toBeGreaterThanOrEqual(1);
    expect(summary.auditLogsDeleted).toBeGreaterThanOrEqual(1);

    const basicMessages = await prisma.chatMessage.findMany({ where: { organizationId: basicOrgId } });
    const premiumMessages = await prisma.chatMessage.findMany({ where: { organizationId: premiumOrgId } });
    expect(basicMessages).toHaveLength(1);
    expect(premiumMessages).toHaveLength(1);
    expect(await prisma.auditLog.count({
      where: { organizationId: basicOrgId, action: "TESTE_RETENCAO" },
    })).toBe(0);
  });
});

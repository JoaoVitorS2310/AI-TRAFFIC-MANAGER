import { afterAll, beforeAll, describe, expect, it } from "vitest";

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const { prisma } = await import("@/server/db/prisma");
const { getOrCreateSubscription, changePlan, subscriptionView } = await import(
  "@/server/billing/subscriptions"
);

describe("assinatura por organização", () => {
  let organizationId: string;
  let userId: string;

  beforeAll(async () => {
    const org = await prisma.organization.create({
      data: { name: "Org Plano", slug: `org-plano-${suffix}` },
      select: { id: true },
    });
    organizationId = org.id;
    const user = await prisma.user.create({
      data: { name: "Owner", email: `owner-${suffix}@example.com`, emailVerified: true },
      select: { id: true },
    });
    userId = user.id;
    await prisma.member.create({ data: { organizationId, userId, role: "owner" } });
  });

  afterAll(async () => {
    await prisma.organization.deleteMany({ where: { id: organizationId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("cria plano BASIC por padrão e é idempotente", async () => {
    const first = await getOrCreateSubscription(organizationId);
    const second = await getOrCreateSubscription(organizationId);
    expect(first.planCode).toBe("BASIC");
    expect(second.id).toBe(first.id);
  });

  it("troca de plano registra quem aprovou e os limites atualizados", async () => {
    const result = await changePlan(organizationId, "PRO", userId);
    expect(result.error).toBeNull();

    const view = await subscriptionView(organizationId);
    expect(view.planCode).toBe("PRO");
    expect(view.limits.maxAdAccounts).toBe(5);

    const audit = await prisma.auditLog.findFirst({
      where: { organizationId, action: "PLAN_CHANGED" },
    });
    expect(audit?.actorUserId).toBe(userId);
  });

  it("rejeita plano inexistente", async () => {
    const result = await changePlan(organizationId, "INVALID", userId);
    expect(result.error).toBe("Plano inválido");
  });
});

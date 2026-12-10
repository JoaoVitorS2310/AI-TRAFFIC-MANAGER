import { afterAll, beforeAll, describe, expect, it } from "vitest";

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const { prisma } = await import("@/server/db/prisma");
const {
  getActiveConnection,
  saveActiveConnection,
  revokeConnection,
} = await import("@/server/integrations/meta/oauth");

describe("conexão Meta ativa única por organização", () => {
  let organizationId: string;
  let userId: string;

  beforeAll(async () => {
    const org = await prisma.organization.create({
      data: { name: "Org Meta", slug: `org-meta-${suffix}` },
      select: { id: true },
    });
    organizationId = org.id;
    const user = await prisma.user.create({
      data: { name: "Dono", email: `meta-${suffix}@example.com`, emailVerified: true },
      select: { id: true },
    });
    userId = user.id;
  });

  afterAll(async () => {
    await prisma.organization.deleteMany({ where: { id: organizationId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("substitui a conexão anterior sem deixar duas ativas", async () => {
    const first = await saveActiveConnection({
      organizationId,
      actorUserId: userId,
      metaUserId: "meta-1",
      accessToken: "token-1-longo-o-suficiente",
      scopes: ["ads_read"],
      auditAction: "META_CONNECT",
    });
    const second = await saveActiveConnection({
      organizationId,
      actorUserId: userId,
      metaUserId: "meta-2",
      accessToken: "token-2-longo-o-suficiente",
      scopes: ["ads_read"],
      auditAction: "META_TOKEN_SAVED",
    });

    expect(first.id).not.toBe(second.id);
    const active = await getActiveConnection(organizationId);
    expect(active?.id).toBe(second.id);
    expect(active?.encryptedAccessToken).not.toContain("token-2");
    const statuses = await prisma.metaConnection.findMany({
      where: { organizationId },
      select: { status: true },
    });
    expect(statuses.filter((item) => item.status === "ACTIVE")).toHaveLength(1);
  });

  it("exige o escopo ads_read", async () => {
    await expect(
      saveActiveConnection({
        organizationId,
        actorUserId: userId,
        metaUserId: "meta-3",
        accessToken: "token-3",
        scopes: [],
        auditAction: "META_TOKEN_SAVED",
      }),
    ).rejects.toThrow(/ads_read/);
  });

  it("o banco bloqueia uma segunda conexão ativa", async () => {
    await expect(
      prisma.metaConnection.create({
        data: {
          organizationId,
          encryptedAccessToken: "token-falso",
          scopes: ["ads_read"],
          status: "ACTIVE",
        },
      }),
    ).rejects.toThrow();
  });

  it("desconectar remove a conexão ativa", async () => {
    const active = await getActiveConnection(organizationId);
    expect(active).not.toBeNull();
    await revokeConnection({ organizationId, connectionId: active!.id, actorUserId: userId });
    expect(await getActiveConnection(organizationId)).toBeNull();
  });
});

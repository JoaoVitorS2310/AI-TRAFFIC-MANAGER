import { afterAll, beforeAll, describe, expect, it } from "vitest";

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const { prisma } = await import("@/server/db/prisma");
const {
  generateProposalsFromInsights,
  decideProposal,
  applyProposal,
} = await import("@/server/optimizations/proposals");

describe("ciclo de vida das propostas de otimização", () => {
  let organizationId: string;
  let userId: string;
  let proposalId: string;

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: { name: "Gestor Teste", email: `opt-${suffix}@example.com`, emailVerified: true },
      select: { id: true },
    });
    userId = user.id;

    const org = await prisma.organization.create({
      data: { name: "Org Otimização", slug: `org-opt-${suffix}` },
      select: { id: true },
    });
    organizationId = org.id;

    await prisma.member.create({
      data: { organizationId, userId, role: "owner" },
    });
    await prisma.subscription.create({
      data: { organizationId, planCode: "BASIC" },
    });
    const connection = await prisma.metaConnection.create({
      data: {
        organizationId,
        encryptedAccessToken: `test-encrypted-${suffix}`,
        scopes: ["ads_read", "ads_management"],
      },
      select: { id: true },
    });
    const account = await prisma.adAccount.create({
      data: {
        organizationId,
        connectionId: connection.id,
        metaAccountId: `123${Date.now()}`.slice(0, 15),
        name: "Conta teste",
      },
      select: { id: true },
    });
    const campaign = await prisma.campaign.create({
      data: {
        organizationId,
        adAccountId: account.id,
        metaCampaignId: `camp-${suffix}`,
        name: "Campanha teste",
        dailyBudgetCents: 10000,
      },
      select: { id: true },
    });
    await prisma.aIInsight.create({
      data: {
        organizationId,
        adAccountId: account.id,
        campaignId: campaign.id,
        type: "BUDGET_OPPORTUNITY",
        severity: "LOW",
        title: "Oportunidade",
        description: `CPL de R$ 10,00 em ${campaign.id}`,
        evidenceJson: { cplCents: 1000, leads: 10 },
        recommendationJson: { text: "Aumentar gradualmente" },
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.organization.deleteMany({ where: { id: organizationId } });
    await prisma.$disconnect();
  });

  it("gera proposta PENDING respeitando os limites do plano", async () => {
    const result = await generateProposalsFromInsights(organizationId);
    expect(result.created).toBe(1);

    const proposal = await prisma.optimizationProposal.findFirst({
      where: { organizationId },
    });
    expect(proposal).not.toBeNull();
    expect(proposal?.status).toBe("PENDING");
    expect(proposal?.actionType).toBe("SET_BUDGET");
    proposalId = proposal!.id;

    const limits = proposal!.limitsCheckJson as { valid: boolean; changePct: number };
    expect(limits.valid).toBe(true);
    expect(limits.changePct).toBeLessThanOrEqual(20);
  });

  it("registra quem aprovou a proposta", async () => {
    const result = await decideProposal(organizationId, proposalId, userId, "APPROVE");
    expect(result.error).toBeNull();

    const proposal = await prisma.optimizationProposal.findUnique({ where: { id: proposalId } });
    expect(proposal?.status).toBe("APPROVED");
    expect(proposal?.decidedByUserId).toBe(userId);

    const audit = await prisma.auditLog.findFirst({
      where: { organizationId, action: "PROPOSAL_APPROVED" },
    });
    expect(audit?.actorUserId).toBe(userId);
  });

  it("não executa alteração com a execução desabilitada", async () => {
    const result = await applyProposal(organizationId, proposalId, userId);
    expect(result.error).toContain("desabilitada");

    const proposal = await prisma.optimizationProposal.findUnique({ where: { id: proposalId } });
    expect(proposal?.status).toBe("APPROVED");
  });
});

describe("geração sem conta de anúncios", () => {
  it("retorna motivo amigável em vez de erro 500", async () => {
    const org = await prisma.organization.create({
      data: { name: "Org Sem Conta", slug: `org-sem-conta-${suffix}` },
      select: { id: true },
    });
    try {
      const result = await generateProposalsFromInsights(org.id);
      expect(result.created).toBe(0);
      expect(result.reason).toContain("Conecte uma conta de anúncios");
    } finally {
      await prisma.organization.delete({ where: { id: org.id } });
    }
  });
});

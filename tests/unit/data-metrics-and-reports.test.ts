import { afterAll, beforeAll, describe, expect, it } from "vitest";

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const { prisma } = await import("@/server/db/prisma");
const { getAnalyticsContext } = await import("@/server/services/metrics");
const { generateReport } = await import("@/server/reports/service");

describe("métricas agregadas e relatórios idempotentes", () => {
  let organizationId: string;
  const period = {
    start: new Date("2026-11-01T00:00:00.000Z"),
    end: new Date("2026-11-30T23:59:59.999Z"),
  };

  beforeAll(async () => {
    const org = await prisma.organization.create({
      data: { name: "Org Métricas", slug: `org-metricas-${suffix}` },
      select: { id: true },
    });
    organizationId = org.id;
    const connection = await prisma.metaConnection.create({
      data: { organizationId, encryptedAccessToken: "test-token", scopes: ["ads_read"] },
    });
    const account = await prisma.adAccount.create({
      data: { organizationId, connectionId: connection.id, metaAccountId: `act-${suffix}`, name: "Conta" },
    });
    const campaign = await prisma.campaign.create({
      data: {
        organizationId,
        adAccountId: account.id,
        metaCampaignId: `cmp-${suffix}`,
        name: "Campanha A",
      },
    });
    await prisma.metricDaily.createMany({
      data: [
        { organizationId, adAccountId: account.id, campaignId: campaign.id, date: new Date("2026-11-02"), spendCents: 1000, leads: 2, impressions: 100, clicks: 10 },
        { organizationId, adAccountId: account.id, campaignId: campaign.id, date: new Date("2026-11-03"), spendCents: 2000, leads: 4, impressions: 200, clicks: 20 },
        { organizationId, adAccountId: account.id, campaignId: campaign.id, date: new Date("2026-10-31"), spendCents: 9999, leads: 99, impressions: 999, clicks: 99 },
      ],
    });
  });

  afterAll(async () => {
    await prisma.organization.deleteMany({ where: { id: organizationId } });
    await prisma.$disconnect();
  });

  it("filtra por período no banco e agrega os totais", async () => {
    const context = await getAnalyticsContext(organizationId, { period });
    expect(context.source).toBe("meta");
    expect(context.totals).toMatchObject({ spendCents: 3000, leads: 6, impressions: 300, clicks: 30 });
    expect(context.campaigns).toHaveLength(1);
    expect(context.campaigns[0]).toMatchObject({ spendCents: 3000, leads: 6 });
    expect(context.daily).toHaveLength(2);
    expect(context.geo).toHaveLength(0);
  });

  it("limita o tamanho das listas", async () => {
    const context = await getAnalyticsContext(organizationId, {
      period,
      limits: { daily: 1, campaigns: 1, geo: 1 },
    });
    expect(context.daily).toHaveLength(1);
  });

  it("gera o mesmo relatório em duas chamadas (upsert com sentinela)", async () => {
    const first = await generateReport(organizationId, "WEEKLY", period);
    const second = await generateReport(organizationId, "WEEKLY", period);
    expect(second.id).toBe(first.id);
    const count = await prisma.report.count({
      where: { organizationId, type: "WEEKLY", periodStart: period.start, periodEnd: period.end },
    });
    expect(count).toBe(1);
  });

  it("permite escopo de conta diferente no mesmo período", async () => {
    const account = await prisma.adAccount.findFirstOrThrow({ where: { organizationId } });
    await prisma.report.create({
      data: {
        organizationId,
        adAccountId: account.id,
        adAccountScopeKey: account.id,
        type: "WEEKLY",
        periodStart: period.start,
        periodEnd: period.end,
        status: "GENERATED",
      },
    });
    const count = await prisma.report.count({
      where: { organizationId, type: "WEEKLY", periodStart: period.start, periodEnd: period.end },
    });
    expect(count).toBe(2);
  });
});

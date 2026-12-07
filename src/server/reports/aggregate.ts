import { prisma } from "@/server/db/prisma";
import { getDemoDashboardData } from "@/lib/demo/dashboard";
import { getAnalyticsContext } from "@/server/services/metrics";
import type { ReportType } from "@/generated/prisma/enums";

export type ReportSnapshot = {
  source: "meta" | "demo";
  label: string;
  period: { start: string; end: string };
  generatedAt: string;
  metrics: {
    spendCents: number;
    leads: number;
    cplCents: number;
    ctr: number;
    cpcCents: number;
    cpmCents: number;
  };
  comparison: { spendPct: number | null; leadsPct: number | null; cplPct: number | null };
  bestCampaigns: Array<{ name: string; leads: number; cplCents: number }>;
  attentionCampaigns: Array<{ name: string; leads: number; cplCents: number }>;
  feedback: Array<{ content: string; createdAt: string }>;
  insights: Array<{ title: string; description: string; recommendation: string }>;
  changes: Array<{
    actionType: string;
    status: string;
    reason: string;
    approvedBy: string | null;
    appliedAt: string | null;
  }>;
};

function periodFor(type: ReportType, now = new Date()) {
  const days = type === "WEEKLY" ? 7 : 30;
  const end = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999),
  );
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (days - 1)),
  );
  const previousEnd = new Date(start);
  previousEnd.setUTCDate(previousEnd.getUTCDate() - 1);
  previousEnd.setUTCHours(23, 59, 59, 999);
  const previousStart = new Date(previousEnd);
  previousStart.setUTCDate(previousStart.getUTCDate() - (days - 1));
  previousStart.setUTCHours(0, 0, 0, 0);
  return { start, end, previousStart, previousEnd };
}

function pct(current: number, previous: number) {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export async function buildReportSnapshot(
  organizationId: string,
  type: ReportType,
): Promise<ReportSnapshot> {
  const context = await getAnalyticsContext(organizationId);
  const { start, end, previousStart, previousEnd } = periodFor(type);

  const impressions = context.daily.reduce((total, day) => total + day.impressions, 0);
  const clicks = context.daily.reduce((total, day) => total + day.clicks, 0);
  const metrics = {
    spendCents: context.totals.spendCents,
    leads: context.totals.leads,
    cplCents: context.totals.cplCents,
    ctr: impressions > 0 ? clicks / impressions : 0,
    cpcCents: clicks > 0 ? context.totals.spendCents / clicks : 0,
    cpmCents: impressions > 0 ? (context.totals.spendCents / impressions) * 1000 : 0,
  };

  let previousSpend = 0;
  let previousLeads = 0;
  if (context.source === "demo") {
    const demo = getDemoDashboardData();
    previousSpend = demo.previous.spendCents;
    previousLeads = demo.previous.leads;
  } else {
    const previous = await prisma.metricDaily.aggregate({
      where: {
        organizationId,
        source: "META",
        date: { gte: previousStart, lte: previousEnd },
      },
      _sum: { spendCents: true, leads: true },
    });
    previousSpend = previous._sum.spendCents ?? 0;
    previousLeads = previous._sum.leads ?? 0;
  }

  const [feedback, insights, changes] = await Promise.all([
    prisma.clientFeedback.findMany({
      where: { organizationId, createdAt: { gte: start, lte: end } },
      select: { content: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.aIInsight.findMany({
      where: { organizationId, createdAt: { gte: start, lte: end } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.optimizationProposal.findMany({
      where: {
        organizationId,
        status: { in: ["APPLIED", "ROLLED_BACK", "FAILED"] },
        createdAt: { gte: start, lte: end },
      },
      include: { decidedBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const ranked = [...context.campaigns]
    .filter((campaign) => campaign.leads > 0)
    .sort((a, b) => a.cplCents - b.cplCents);
  const mapCampaign = (campaign: (typeof ranked)[number]) => ({
    name: campaign.name,
    leads: campaign.leads,
    cplCents: campaign.cplCents,
  });

  return {
    source: context.source,
    label: context.label,
    period: { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) },
    generatedAt: new Date().toISOString(),
    metrics,
    comparison: {
      spendPct: pct(metrics.spendCents, previousSpend),
      leadsPct: pct(metrics.leads, previousLeads),
      cplPct: pct(metrics.cplCents, previousLeads ? Math.round(previousSpend / previousLeads) : 0),
    },
    bestCampaigns: ranked.slice(0, 3).map(mapCampaign),
    attentionCampaigns: ranked.slice(-3).reverse().map(mapCampaign),
    feedback: feedback.map((item) => ({
      content: item.content,
      createdAt: item.createdAt.toISOString(),
    })),
    insights: insights.map((insight) => ({
      title: insight.title,
      description: insight.description,
      recommendation:
        insight.recommendationJson && typeof insight.recommendationJson === "object"
          ? String((insight.recommendationJson as { text?: string }).text ?? "")
          : "",
    })),
    changes: changes.map((change) => ({
      actionType: change.actionType,
      status: change.status,
      reason: change.reason,
      approvedBy: change.decidedBy?.name ?? null,
      appliedAt: change.appliedAt?.toISOString() ?? null,
    })),
  };
}

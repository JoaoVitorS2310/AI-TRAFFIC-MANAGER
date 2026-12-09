import { prisma } from "@/server/db/prisma";
import type { InsightType, Severity } from "@/generated/prisma/enums";
import type { InsightDraft } from "./insights-engine";

export async function saveInsights(
  organizationId: string,
  insights: InsightDraft[],
  context: { campaignId?: string | null; campaignName?: string | null; source?: string; label?: string } = {},
) {
  if (insights.length === 0) return 0;

  // Insights de demo referenciam IDs fictícios; não podem virar FK no banco do usuário.
  const data = [];
  for (const insight of insights) {
    const campaign = insight.campaignId
      ? await prisma.campaign.findFirst({
          where: { id: insight.campaignId, organizationId },
          select: { id: true },
        })
      : null;
    data.push({
      organizationId,
      type: insight.type as InsightType,
      severity: insight.severity as Severity,
      title: insight.title,
      description: insight.description,
      evidenceJson: insight.evidence,
      recommendationJson: { text: insight.recommendation },
      campaignId: campaign?.id ?? null,
      contextJson: {
        demoCampaignId: insight.campaignId ?? null,
        campaignId: campaign?.id ?? null,
        campaignName: context.campaignName ?? null,
        source: context.source ?? "demo",
        label: context.label ?? null,
      },
    });
  }

  const result = await prisma.aIInsight.createMany({ data });

  return result.count;
}

export async function listInsights(organizationId: string, limit = 30) {
  return prisma.aIInsight.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getInsight(organizationId: string, insightId: string) {
  return prisma.aIInsight.findFirst({ where: { id: insightId, organizationId } });
}

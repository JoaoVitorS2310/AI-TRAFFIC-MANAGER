import { prisma } from "@/server/db/prisma";
import type { InsightType, Severity } from "@/generated/prisma/enums";
import type { InsightDraft } from "./insights-engine";

export async function saveInsights(organizationId: string, insights: InsightDraft[]) {
  if (insights.length === 0) return 0;

  const result = await prisma.aIInsight.createMany({
    data: insights.map((insight) => ({
      organizationId,
      type: insight.type as InsightType,
      severity: insight.severity as Severity,
      title: insight.title,
      description: insight.description,
      evidenceJson: insight.evidence,
      recommendationJson: { text: insight.recommendation },
      campaignId: insight.campaignId,
    })),
  });

  return result.count;
}

export async function listInsights(organizationId: string, limit = 30) {
  return prisma.aIInsight.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

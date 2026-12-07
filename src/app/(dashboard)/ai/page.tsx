import { requireTenant } from "@/server/auth/tenant";
import { listInsights } from "@/server/ai/insights-store";
import { getAnalyticsContext } from "@/server/services/metrics";
import { InsightsPanel, type InsightView } from "@/components/ai/insights-panel";

export const metadata = { title: "Insights da IA" };

export default async function AiPage() {
  const tenant = await requireTenant();
  const [insights, context] = await Promise.all([
    listInsights(tenant.organizationId),
    getAnalyticsContext(tenant.organizationId),
  ]);

  const initialInsights: InsightView[] = insights.map((insight) => ({
    id: insight.id,
    type: insight.type,
    severity: insight.severity,
    title: insight.title,
    description: insight.description,
    evidenceJson: insight.evidenceJson,
    recommendationJson: insight.recommendationJson,
    createdAt: insight.createdAt.toISOString(),
  }));

  return (
    <InsightsPanel
      initialInsights={initialInsights}
      sourceLabel={context.label}
      isDemo={context.source === "demo"}
    />
  );
}

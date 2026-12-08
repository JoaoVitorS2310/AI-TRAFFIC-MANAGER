import { Bot } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { listInsights } from "@/server/ai/insights-store";
import { getAnalyticsContext } from "@/server/services/metrics";
import { hasLlmCredentials } from "@/server/ai/analysis";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Badge } from "@/components/ui/badge";
import { AnalyzeButton } from "@/components/ai/analyze-button";
import { InsightsPanel, type InsightView } from "@/components/ai/insights-panel";

export const metadata = { title: "Insights da IA" };

export default async function AiPage() {
  const tenant = await requireTenant();
  const [insights, context] = await Promise.all([
    listInsights(tenant.organizationId),
    getAnalyticsContext(tenant.organizationId),
  ]);

  const items: InsightView[] = insights.map((insight) => ({
    id: insight.id,
    type: insight.type,
    severity: insight.severity,
    title: insight.title,
    description: insight.description,
    evidenceJson: insight.evidenceJson,
    recommendationJson: insight.recommendationJson,
  }));

  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Insights da IA"
          description="Diagnósticos calculados a partir das métricas disponíveis, com evidência e recomendação."
          breadcrumb={[{ label: "Painel" }, { label: "Inteligência" }, { label: "Insights da IA" }]}
          actions={<AnalyzeButton />}
          badge={<Badge variant={context.source === "demo" ? "warning" : "success"}>{context.label}</Badge>}
        />
        <InsightsPanel
          insights={items}
          isDemo={context.source === "demo"}
          mode={hasLlmCredentials() ? "llm" : "rules"}
        />
      </div>
    </PageTransition>
  );
}

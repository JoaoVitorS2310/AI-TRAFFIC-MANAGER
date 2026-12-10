import { Suspense } from "react";
import { MessageSquareText } from "lucide-react";
import Link from "next/link";
import { requireTenant } from "@/server/auth/tenant";
import { listInsights } from "@/server/ai/insights-store";
import { getAnalyticsContext } from "@/server/services/metrics";
import { hasLlmCredentials } from "@/server/ai/analysis";
import { prisma } from "@/server/db/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { InsightsPanel, type InsightView } from "@/components/ai/insights-panel";

export const metadata = { title: "Insights da IA" };

async function InsightsContent() {
  const tenant = await requireTenant();
  const [insights, context, proposalCounts] = await Promise.all([
    listInsights(tenant.organizationId),
    getAnalyticsContext(tenant.organizationId),
    prisma.optimizationProposal.groupBy({
      by: ["insightId"],
      where: { organizationId: tenant.organizationId, insightId: { not: null } },
      _count: { id: true },
    }),
  ]);

  const names = new Map(context.campaigns.map((campaign) => [campaign.id, campaign.name]));
  const items: InsightView[] = insights.map((insight) => {
    const ctx = insight.contextJson as Record<string, unknown> | null;
    const campaignId = typeof ctx?.demoCampaignId === "string" ? ctx.demoCampaignId : insight.campaignId;
    return {
      id: insight.id,
      type: insight.type,
      severity: insight.severity,
      title: insight.title,
      description: insight.description,
      evidenceJson: insight.evidenceJson,
      recommendationJson: insight.recommendationJson,
      contextJson: insight.contextJson,
      campaignLabel:
        typeof ctx?.campaignName === "string"
          ? ctx.campaignName
          : campaignId
            ? names.get(campaignId) ?? null
            : null,
      proposalCount: proposalCounts.find((item) => item.insightId === insight.id)?._count.id ?? 0,
    };
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Insights da IA"
        description="Escolha uma campanha, salve a análise e transforme descobertas em conversa ou proposta de otimização."
        breadcrumb={[{ label: "Painel" }, { label: "Inteligência" }, { label: "Insights da IA" }]}
        badge={<Badge variant={context.source === "demo" ? "warning" : "success"}>{context.label}</Badge>}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/chat/assistente" transitionTypes={["nav-forward"]}>
              <MessageSquareText aria-hidden /> Abrir conversas
            </Link>
          </Button>
        }
      />
      <InsightsPanel
        insights={items}
        campaigns={context.campaigns.map((campaign) => ({ id: campaign.id, name: campaign.name }))}
        isDemo={context.source === "demo"}
        mode={hasLlmCredentials() ? "llm" : "rules"}
      />
    </div>
  );
}

export default function AiPage() {
  return (
    <PageTransition>
      <Suspense fallback={<div aria-busy="true" className="flex flex-col gap-4"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-72 rounded-xl" /></div>}>
        <InsightsContent />
      </Suspense>
    </PageTransition>
  );
}

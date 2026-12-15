import { Suspense } from "react";
import { MessageSquare } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { getInsight } from "@/server/ai/insights-store";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatPanel, type ChatInsight } from "@/components/ai/chat-panel";

export const metadata = { title: "Assistente de IA" };

async function ChatContent({ insightId }: { insightId?: string }) {
  const tenant = await requireTenant();
  const insight = insightId ? await getInsight(tenant.organizationId, insightId) : null;
  const ctx = insight?.contextJson as Record<string, unknown> | null;

  const chatInsight: ChatInsight | null = insight
    ? {
        id: insight.id,
        title: insight.title,
        description: insight.description,
        evidence: (insight.evidenceJson ?? {}) as Record<string, unknown>,
        recommendation:
          insight.recommendationJson && typeof insight.recommendationJson === "object"
            ? String((insight.recommendationJson as { text?: string }).text ?? "")
            : "",
        campaignName: typeof ctx?.campaignName === "string" ? ctx.campaignName : null,
      }
    : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Assistente"
        description={
          chatInsight
            ? `Conversa iniciada a partir do insight “${chatInsight.title}”.`
            : "Conte o que está acontecendo e a IA cruza isso com as métricas salvas."
        }
        breadcrumb={[{ label: "Painel" }, { label: "Inteligência" }, { label: "Conversas" }]}
        badge={<Badge variant="outline"><MessageSquare aria-hidden className="size-3" /> Histórico salvo</Badge>}
      />
      <ChatPanel insight={chatInsight} />
    </div>
  );
}

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ insightId?: string }>;
}) {
  const { insightId } = await searchParams;

  return (
    <PageTransition>
      <Suspense fallback={<div aria-busy="true" className="flex flex-col gap-4"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-96 rounded-xl" /></div>}>
        <ChatContent insightId={insightId} />
      </Suspense>
    </PageTransition>
  );
}

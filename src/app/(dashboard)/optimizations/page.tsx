import { Suspense } from "react";
import { requireTenant } from "@/server/auth/tenant";
import { hasPermission } from "@/server/auth/permissions";
import { prisma } from "@/server/db/prisma";
import { getServerEnv } from "@/lib/env";
import { getInsight } from "@/server/ai/insights-store";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Skeleton } from "@/components/ui/skeleton";
import { ProposalsPanel, type ProposalView } from "@/components/optimizations/proposals-panel";

export const metadata = { title: "Aprovações" };

async function ProposalsContent({ insightId }: { insightId?: string }) {
  const tenant = await requireTenant();
  const insight = insightId ? await getInsight(tenant.organizationId, insightId) : null;

  const proposals = await prisma.optimizationProposal.findMany({
    where: {
      organizationId: tenant.organizationId,
      ...(insightId ? { insightId } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { decidedBy: { select: { name: true } }, appliedBy: { select: { name: true } } },
  });

  const items: ProposalView[] = proposals.map((proposal) => ({
    id: proposal.id,
    actionType: proposal.actionType,
    status: proposal.status,
    targetMetaId: proposal.targetMetaId ?? "—",
    reason: proposal.reason,
    expectedImpact: proposal.expectedImpact,
    currentValueJson: proposal.currentValueJson,
    proposedValueJson: proposal.proposedValueJson,
    limitsCheckJson: proposal.limitsCheckJson,
    failureReason: proposal.failureReason,
    decidedByName: proposal.decidedBy?.name ?? null,
    appliedByName: proposal.appliedBy?.name ?? null,
  }));

  return (
    <ProposalsPanel
      proposals={items}
      canApprove={hasPermission(tenant.role, "PROPOSAL_APPROVE")}
      executionEnabled={getServerEnv().OPTIMIZATION_EXECUTION_ENABLED === "true"}
      insight={insight ? { id: insight.id, title: insight.title } : null}
    />
  );
}

export default async function OptimizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ insightId?: string }>;
}) {
  const { insightId } = await searchParams;

  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Aprovações"
          description="O que a IA propõe, o que você aprova e o que já foi aplicado. Nada muda na Meta sem a sua decisão."
          breadcrumb={[{ label: "Painel", href: "/dashboard" }, { label: "Aprovações" }]}
        />
        <Suspense fallback={<div aria-busy="true" className="flex flex-col gap-4"><Skeleton className="h-24 rounded-xl" /><Skeleton className="h-72 rounded-xl" /></div>}>
          <ProposalsContent insightId={insightId} />
        </Suspense>
      </div>
    </PageTransition>
  );
}

import { requireTenant } from "@/server/auth/tenant";
import { hasPermission } from "@/server/auth/permissions";
import { prisma } from "@/server/db/prisma";
import { getServerEnv } from "@/lib/env";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { ProposalsPanel, type ProposalView } from "@/components/optimizations/proposals-panel";

export const metadata = { title: "Otimizações" };

export default async function OptimizationsPage() {
  const tenant = await requireTenant();
  const proposals = await prisma.optimizationProposal.findMany({
    where: { organizationId: tenant.organizationId },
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
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Otimizações"
          description="Propostas da IA, aprovação humana e histórico completo de alterações."
          breadcrumb={[{ label: "Painel" }, { label: "Inteligência" }, { label: "Otimizações" }]}
        />
        <ProposalsPanel
          proposals={items}
          canApprove={hasPermission(tenant.role, "PROPOSAL_APPROVE")}
          executionEnabled={getServerEnv().OPTIMIZATION_EXECUTION_ENABLED === "true"}
        />
      </div>
    </PageTransition>
  );
}

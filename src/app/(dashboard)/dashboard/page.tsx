import { Suspense } from "react";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { getAnalyticsContext } from "@/server/services/metrics";
import { getCompanyProfile } from "@/server/services/company-profile";
import { listInsights } from "@/server/ai/insights-store";
import { PageTransition } from "@/components/ui/page-transition";
import { Skeleton } from "@/components/ui/skeleton";
import { ResumeDashboard } from "@/components/dashboard/resume-dashboard";

export const metadata = { title: "Resumo" };

const hour = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });

async function ResumeContent() {
  const tenant = await requireTenant();
  const organizationId = tenant.organizationId;

  const [analytics, profile, insights, metaConnection, subscription, pendingProposals] =
    await Promise.all([
      getAnalyticsContext(organizationId),
      getCompanyProfile(organizationId),
      listInsights(organizationId),
      prisma.metaConnection.findFirst({
        where: { organizationId },
        select: { status: true, encryptedAccessToken: true, tokenExpiresAt: true },
      }),
      prisma.subscription.findUnique({
        where: { organizationId },
        select: { status: true, trialEndsAt: true, currentPeriodEnd: true },
      }),
      prisma.optimizationProposal.count({
        where: { organizationId, status: "PENDING" },
      }),
    ]);

  const metaConnected = Boolean(
    metaConnection &&
      metaConnection.status === "ACTIVE" &&
      metaConnection.encryptedAccessToken &&
      (!metaConnection.tokenExpiresAt || metaConnection.tokenExpiresAt.getTime() > Date.now()),
  );

  return (
    <ResumeDashboard
      analytics={analytics}
      profile={profile}
      insights={insights.slice(0, 10)}
      metaConnected={metaConnected}
      subscription={subscription}
      pendingProposals={pendingProposals}
      updatedAt={hour.format(new Date())}
    />
  );
}

export default function DashboardPage() {
  return (
    <PageTransition>
      <Suspense
        fallback={
          <div aria-busy="true" className="flex flex-col gap-6">
            <Skeleton className="h-16" />
            <Skeleton className="h-40 rounded-lg" />
          </div>
        }
      >
        <ResumeContent />
      </Suspense>
    </PageTransition>
  );
}

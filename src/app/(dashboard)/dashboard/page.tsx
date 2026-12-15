import { Suspense } from "react";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { getAnalyticsContext } from "@/server/services/metrics";
import { getCompanyProfile } from "@/server/services/company-profile";
import { listInsights } from "@/server/ai/insights-store";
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

  const now = Date.now();
  const metaTokenExpired = Boolean(
    metaConnection &&
    metaConnection.status === "ACTIVE" &&
    metaConnection.tokenExpiresAt &&
    metaConnection.tokenExpiresAt.getTime() <= now,
  );
  const metaConnected = Boolean(
    metaConnection &&
    metaConnection.status === "ACTIVE" &&
    metaConnection.encryptedAccessToken &&
    (!metaConnection.tokenExpiresAt || metaConnection.tokenExpiresAt.getTime() > now),
  );

  const firstName = tenant.userName?.trim().split(/\s+/)[0] || tenant.userEmail.split("@")[0] || "";

  return (
    <ResumeDashboard
      analytics={analytics}
      profile={profile}
      insights={insights.slice(0, 10)}
      metaConnected={metaConnected}
      metaTokenExpired={metaTokenExpired}
      subscription={subscription}
      pendingProposals={pendingProposals}
      updatedAt={hour.format(new Date())}
      firstName={firstName}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div aria-busy="true" className="flex flex-col gap-12">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-5 w-full max-w-sm" />
          </div>
          <Skeleton className="h-52 w-full rounded-lg" />
          <Skeleton className="h-44 w-full rounded-lg" />
        </div>
      }
    >
      <ResumeContent />
    </Suspense>
  );
}

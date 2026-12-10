import { Suspense } from "react";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { getPlanLimits } from "@/lib/plans/limits";
import { Skeleton } from "@/components/ui/skeleton";
import { AnalyticsView } from "./analytics-view";

export const metadata = { title: "Tráfego pago" };

async function AnalyticsData() {
  const tenant = await requireTenant();
  const [subscription, organization] = await Promise.all([
    prisma.subscription.findUnique({
      where: { organizationId: tenant.organizationId },
      select: { planCode: true },
    }),
    prisma.organization.findUnique({
      where: { id: tenant.organizationId },
      select: { createdAt: true },
    }),
  ]);
  const limits = getPlanLimits(subscription?.planCode);

  return (
    <AnalyticsView
      showAudience={limits.showAudienceInsights}
      startDate={organization?.createdAt.toISOString()}
    />
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<div aria-busy="true" className="flex flex-col gap-4"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-80 rounded-xl" /></div>}>
      <AnalyticsData />
    </Suspense>
  );
}

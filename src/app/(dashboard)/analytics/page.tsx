import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { getPlanLimits } from "@/lib/plans/limits";
import { AnalyticsView } from "./analytics-view";

export const metadata = { title: "Tráfego pago" };

export default async function AnalyticsPage() {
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

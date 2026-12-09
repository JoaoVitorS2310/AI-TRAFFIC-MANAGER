import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { getPlanLimits } from "@/lib/plans/limits";
import { AnalyticsView } from "./analytics-view";

export const metadata = { title: "Tráfego pago" };

export default async function AnalyticsPage() {
  const tenant = await requireTenant();
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId: tenant.organizationId },
    select: { planCode: true },
  });
  const limits = getPlanLimits(subscription?.planCode);

  return <AnalyticsView showAudience={limits.showAudienceInsights} />;
}

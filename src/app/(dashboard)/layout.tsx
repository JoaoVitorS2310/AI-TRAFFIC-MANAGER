import { redirect } from "next/navigation";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RenewalNotice } from "@/components/billing/renewal-notice";

function accessExpired(subscription: { status: string; currentPeriodEnd: Date | null } | null | undefined) {
  return (
    subscription?.status === "PAST_DUE" ||
    (subscription?.status === "CANCELED" &&
      (!subscription.currentPeriodEnd || subscription.currentPeriodEnd.getTime() <= Date.now()))
  );
}

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const tenant = await requireTenant();
  const [memberships, subscription] = await Promise.all([
    prisma.member.findMany({
      where: { userId: tenant.userId },
      select: { organization: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.subscription.findUnique({
      where: { organizationId: tenant.organizationId },
      select: { status: true, currentPeriodEnd: true },
    }),
  ]);

  if (accessExpired(subscription)) redirect("/regularizar");

  return (
    <DashboardShell
      userEmail={tenant.userEmail}
      organizationId={tenant.organizationId}
      organizationName={tenant.organizationName}
      role={tenant.role}
      organizations={memberships.map((item) => item.organization)}
    >
      {children}
      <RenewalNotice />
    </DashboardShell>
  );
}

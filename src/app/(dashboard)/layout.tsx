import { redirect } from "next/navigation";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RenewalNotice } from "@/components/billing/renewal-notice";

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

  const accessExpired =
    subscription?.status === "PAST_DUE" ||
    (subscription?.status === "CANCELED" &&
      (!subscription.currentPeriodEnd || subscription.currentPeriodEnd.getTime() <= Date.now()));
  if (accessExpired) redirect("/regularizar");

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

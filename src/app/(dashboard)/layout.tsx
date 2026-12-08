import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const tenant = await requireTenant();
  const memberships = await prisma.member.findMany({
    where: { userId: tenant.userId },
    select: { organization: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <DashboardShell
      userEmail={tenant.userEmail}
      organizationId={tenant.organizationId}
      organizationName={tenant.organizationName}
      role={tenant.role}
      organizations={memberships.map((item) => item.organization)}
    >
      {children}
    </DashboardShell>
  );
}

import { redirect } from "next/navigation";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { RenewalNotice } from "@/components/billing/renewal-notice";

function accessExpired(
  subscription: { status: string; currentPeriodEnd: Date | null } | null | undefined,
) {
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
  const [memberships, subscription, metaConnection] = await Promise.all([
    prisma.member.findMany({
      where: { userId: tenant.userId },
      select: { organization: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.subscription.findUnique({
      where: { organizationId: tenant.organizationId },
      select: { status: true, currentPeriodEnd: true },
    }),
    // Só o necessário para dizer a verdade no topo: ativa e com token válido.
    prisma.metaConnection.findFirst({
      where: { organizationId: tenant.organizationId },
      select: { status: true, encryptedAccessToken: true, tokenExpiresAt: true },
    }),
  ]);

  if (accessExpired(subscription)) redirect("/regularizar");

  const metaConnected = Boolean(
    metaConnection &&
    metaConnection.status === "ACTIVE" &&
    metaConnection.encryptedAccessToken &&
    (!metaConnection.tokenExpiresAt || metaConnection.tokenExpiresAt.getTime() > Date.now()),
  );

  return (
    <DashboardShell
      userEmail={tenant.userEmail}
      organizationId={tenant.organizationId}
      organizationName={tenant.organizationName}
      organizations={memberships.map((item) => item.organization)}
      metaConnected={metaConnected}
    >
      {children}
      <RenewalNotice />
    </DashboardShell>
  );
}

import { redirect } from "next/navigation";
import { requireTenant, type TenantContext } from "@/server/auth/tenant";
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

/**
 * Casca autenticada do produto: menu, topo e busca em volta do conteúdo.
 *
 * Fica fora de `layout.tsx` para que telas fora do grupo `(dashboard)` — como o
 * pagamento — também apareçam dentro do Shark Flow, em vez de parecerem outro
 * site no meio do fluxo. `blockExpired={false}` mantém o pagamento acessível a
 * quem está com a assinatura vencida.
 */
export async function AppShell({
  children,
  tenant,
  blockExpired = true,
  renewal = true,
}: {
  children: React.ReactNode;
  /** Já resolvido pela página, para não consultar a sessão duas vezes. */
  tenant?: TenantContext;
  blockExpired?: boolean;
  renewal?: boolean;
}) {
  const context = tenant ?? (await requireTenant());

  const [memberships, subscription, metaConnection] = await Promise.all([
    prisma.member.findMany({
      where: { userId: context.userId },
      select: { organization: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.subscription.findUnique({
      where: { organizationId: context.organizationId },
      select: { status: true, currentPeriodEnd: true },
    }),
    // Só o necessário para dizer a verdade no topo: ativa e com token válido.
    prisma.metaConnection.findFirst({
      where: { organizationId: context.organizationId },
      select: { status: true, encryptedAccessToken: true, tokenExpiresAt: true },
    }),
  ]);

  if (blockExpired && accessExpired(subscription)) redirect("/regularizar");

  const metaConnected = Boolean(
    metaConnection &&
      metaConnection.status === "ACTIVE" &&
      metaConnection.encryptedAccessToken &&
      (!metaConnection.tokenExpiresAt || metaConnection.tokenExpiresAt.getTime() > Date.now()),
  );

  return (
    <DashboardShell
      userEmail={context.userEmail}
      organizationId={context.organizationId}
      organizationName={context.organizationName}
      organizations={memberships.map((item) => item.organization)}
      metaConnected={metaConnected}
    >
      {children}
      {renewal && <RenewalNotice />}
    </DashboardShell>
  );
}

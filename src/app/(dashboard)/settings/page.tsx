import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { getServerEnv } from "@/lib/env";
import { MembersPanel } from "@/components/settings/members-panel";
import { MetaConnectionPanel } from "@/components/settings/meta-connection";

export const metadata = { title: "Configurações" };

const statusMessages: Record<string, string> = {
  connected: "Conta Meta conectada com sucesso.",
  invalid_callback: "A autorização foi cancelada ou expirou. Tente novamente.",
  missing_scope: "A permissão ads_read não foi concedida. Conceda as permissões solicitadas.",
  error: "Não foi possível concluir a conexão com a Meta.",
};

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ meta?: string }>;
}) {
  const [tenant, query] = await Promise.all([requireTenant(), searchParams]);
  const env = getServerEnv();

  const [subscription, connections, accounts] = await Promise.all([
    prisma.subscription.findUnique({
      where: { organizationId: tenant.organizationId },
      select: { planCode: true, status: true },
    }),
    prisma.metaConnection.findMany({
      where: { organizationId: tenant.organizationId },
      orderBy: { connectedAt: "desc" },
      take: 5,
      select: {
        id: true,
        metaUserId: true,
        scopes: true,
        status: true,
        connectedAt: true,
        tokenExpiresAt: true,
      },
    }),
    prisma.adAccount.findMany({
      where: { organizationId: tenant.organizationId },
      orderBy: { createdAt: "desc" },
      select: { id: true, metaAccountId: true, name: true, lastSyncedAt: true },
    }),
  ]);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Organização <strong>{tenant.organizationName}</strong> · papel <strong>{tenant.role}</strong>
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Plano e conta</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Plano atual</dt>
            <dd className="mt-1 font-medium">{subscription?.planCode ?? "BASIC"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Status</dt>
            <dd className="mt-1 font-medium">{subscription?.status ?? "Sem assinatura"}</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">
          Cobrança e limites por plano serão implementados na Etapa 9.
        </p>
      </section>

      <MetaConnectionPanel
        configured={Boolean(env.META_APP_ID && env.META_APP_SECRET && env.META_OAUTH_REDIRECT_URI)}
        connections={connections.map((connection) => ({
          ...connection,
          connectedAt: connection.connectedAt.toISOString(),
          tokenExpiresAt: connection.tokenExpiresAt?.toISOString() ?? null,
        }))}
        accounts={accounts.map((account) => ({
          ...account,
          lastSyncedAt: account.lastSyncedAt?.toISOString() ?? null,
        }))}
        statusMessage={query.meta ? (statusMessages[query.meta] ?? null) : null}
      />

      <MembersPanel organizationId={tenant.organizationId} role={tenant.role} />
    </div>
  );
}

import { AlertTriangle, CreditCard, PlugZap, Users } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { hasPermission } from "@/server/auth/permissions";
import { prisma } from "@/server/db/prisma";
import { getServerEnv } from "@/lib/env";
import { getPlan } from "@/lib/plans/catalog";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/status-pill";
import { MembersPanel } from "@/components/settings/members-panel";
import { CancelPanel } from "@/components/settings/cancel-panel";
import { MetaConnectionPanel } from "@/components/settings/meta-connection";
import { PlansPanel } from "@/components/settings/plans-panel";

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
  searchParams: Promise<{ meta?: string; checkout?: string }>;
}) {
  const [tenant, query] = await Promise.all([requireTenant(), searchParams]);
  const env = getServerEnv();
  const configured = Boolean(env.META_APP_ID && env.META_APP_SECRET && env.META_OAUTH_REDIRECT_URI);

  const [subscription, connections, accounts] = await Promise.all([
    prisma.subscription.findUnique({
      where: { organizationId: tenant.organizationId },
      select: { planCode: true, status: true, externalCustomerId: true, currentPeriodEnd: true, commitmentEnd: true },
    }),
    prisma.metaConnection.findMany({
      where: { organizationId: tenant.organizationId },
      orderBy: { connectedAt: "desc" },
      take: 5,
      select: { id: true, metaUserId: true, scopes: true, status: true, connectedAt: true, tokenExpiresAt: true },
    }),
    prisma.adAccount.findMany({
      where: { organizationId: tenant.organizationId },
      orderBy: { createdAt: "desc" },
      select: { id: true, metaAccountId: true, name: true, lastSyncedAt: true },
    }),
  ]);

  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Configurações"
          description={`Organização ${tenant.organizationName} · seu papel: ${tenant.role}.`}
          breadcrumb={[{ label: "Painel" }, { label: "Conta" }, { label: "Configurações" }]}
        />

        {query.checkout === "success" && (
          <div className="rounded-lg border border-success/30 bg-success-soft p-4 text-sm text-success" role="status">
            Pagamento aprovado. A assinatura será atualizada quando o Stripe confirmar o evento por webhook.
          </div>
        )}
        {query.checkout === "cancel" && (
          <div className="rounded-lg border border-warning/30 bg-warning-soft p-4 text-sm text-warning" role="status">
            Checkout cancelado. Nenhuma cobrança foi feita.
          </div>
        )}

        <Card className="atm-surface atm-lift overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div className="flex gap-3">
              <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm"><CreditCard aria-hidden className="size-[18px]" /></span>
              <div>
                <CardTitle>Planos e assinatura</CardTitle>
                <CardDescription>Assinaturas mensais em BRL, cobradas pelo Stripe.</CardDescription>
              </div>
            </div>
            <StatusPill label={subscription?.planCode ?? "BASIC"} tone="primary" />
          </CardHeader>
          <CardContent>
            <PlansPanel
              currentPlan={subscription?.planCode ?? "BASIC"}
              status={subscription?.status ?? "Sem assinatura"}
              canManage={hasPermission(tenant.role, "BILLING_MANAGE")}
              currentPeriodEnd={subscription?.currentPeriodEnd?.toISOString() ?? null}
            />
          </CardContent>
        </Card>

        <Card className="atm-surface atm-lift overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div className="flex gap-3">
              <span className="flex size-9 items-center justify-center rounded-sm bg-primary-soft text-primary"><PlugZap aria-hidden className="size-4" /></span>
              <div>
                <CardTitle>Integração com Meta Ads</CardTitle>
                <CardDescription>OAuth oficial e tokens cifrados no servidor.</CardDescription>
              </div>
            </div>
            <StatusPill label={configured ? "Configurada" : "Não configurada"} tone={configured ? "success" : "warning"} />
          </CardHeader>
          <CardContent>
            <MetaConnectionPanel
              configured={configured}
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
          </CardContent>
        </Card>

        <Card className="atm-surface atm-lift overflow-hidden">
          <CardHeader className="flex gap-3">
            <span className="flex size-9 items-center justify-center rounded-sm bg-primary-soft text-primary"><Users aria-hidden className="size-4" /></span>
            <div>
              <CardTitle>Membros e permissões</CardTitle>
              <CardDescription>Convites respeitam o limite de usuários do plano.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <MembersPanel organizationId={tenant.organizationId} role={tenant.role} />
          </CardContent>
        </Card>

        <Card className="atm-surface overflow-hidden">
          <CardHeader className="flex gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive"><AlertTriangle aria-hidden className="size-4" /></span>
            <div>
              <CardTitle>Cancelamento da assinatura</CardTitle>
              <CardDescription>Revise as condições antes de cancelar. Esta é a última seção das configurações.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <CancelPanel
              planName={getPlan(subscription?.planCode ?? "BASIC")?.name ?? "Básico"}
              currentPeriodEnd={subscription?.currentPeriodEnd?.toISOString() ?? null}
              commitmentEnd={subscription?.commitmentEnd?.toISOString() ?? null}
            />
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}

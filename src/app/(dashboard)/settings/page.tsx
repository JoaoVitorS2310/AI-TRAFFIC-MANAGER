import { Suspense } from "react";
import { AlertTriangle, CreditCard, ExternalLink, GraduationCap, PlugZap, Users } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { hasPermission } from "@/server/auth/permissions";
import { prisma } from "@/server/db/prisma";
import { getServerEnv } from "@/lib/env";
import { getPlan } from "@/lib/plans/catalog";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/status-pill";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { MembersPanel } from "@/components/settings/members-panel";
import { CancelPanel } from "@/components/settings/cancel-panel";
import { MetaConnectionPanel } from "@/components/settings/meta-connection";
import { PlansPanel } from "@/components/settings/plans-panel";
import { ExperiencePanel } from "@/components/settings/experience-panel";

export const metadata = { title: "Configurações" };

const statusMessages: Record<string, string> = {
  connected: "Conta Meta conectada com sucesso.",
  invalid_callback: "A autorização foi cancelada ou expirou. Tente novamente.",
  missing_scope: "A permissão ads_read não foi concedida. Conceda as permissões solicitadas.",
  error: "Não foi possível concluir a conexão com a Meta.",
};

async function SettingsData({ statusMessage }: { statusMessage: string | null }) {
  const tenant = await requireTenant();
  const env = getServerEnv();
  const configured = Boolean(env.META_APP_ID && env.META_APP_SECRET && env.META_OAUTH_REDIRECT_URI);

  const [subscription, connections, accounts, profile] = await Promise.all([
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
    prisma.companyProfile.findUnique({
      where: { organizationId: tenant.organizationId },
      select: { trafficProfile: true },
    }),
  ]);

  return (
    <>
      <Card className="atm-surface atm-lift overflow-hidden">
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
          <div className="flex gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm"><GraduationCap aria-hidden className="size-[18px]" /></span>
            <div>
              <h2 className="text-base font-semibold leading-tight text-balance">Como você quer usar o Shark Flow?</h2>
              <CardDescription>Troque entre o modo iniciante e o modo profissional quando quiser.</CardDescription>
            </div>
          </div>
          <StatusPill label={profile?.trafficProfile === "beginner" ? "Iniciante" : "Profissional"} tone="primary" />
        </CardHeader>
        <CardContent>
          <ExperiencePanel current={profile?.trafficProfile === "beginner" ? "beginner" : "manager"} />
        </CardContent>
      </Card>

      <Card className="atm-surface atm-lift overflow-hidden">
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
          <div className="flex gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm"><CreditCard aria-hidden className="size-[18px]" /></span>
            <div>
              <h2 className="text-base font-semibold leading-tight text-balance">Planos e assinatura</h2>
              <CardDescription>Assinaturas mensais em BRL, cobradas pelo Stripe.</CardDescription>
            </div>
          </div>
          <StatusPill label={getPlan(subscription?.planCode ?? "BASIC")?.name ?? "Básico"} tone="primary" />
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
              <h2 className="text-base font-semibold leading-tight text-balance">Integração com Meta Ads</h2>
              <CardDescription>OAuth oficial e tokens cifrados no servidor.</CardDescription>
            </div>
          </div>
          <StatusPill label={configured ? "Configurada" : "Não configurada"} tone={configured ? "success" : "warning"} />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {configured && connections.length === 0 && (
            <EmptyState
              icon={PlugZap}
              title="Nenhuma conta Meta conectada"
              description="Conecte sua conta para trazer campanhas, conjuntos e métricas reais para o painel."
              action={
                <Button asChild>
                  <a href="/api/integrations/meta/oauth/start">
                    Conectar conta <ExternalLink aria-hidden className="size-4" />
                  </a>
                </Button>
              }
            />
          )}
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
            statusMessage={statusMessage}
          />
        </CardContent>
      </Card>

      <Card className="atm-surface atm-lift overflow-hidden">
        <CardHeader className="flex gap-3">
          <span className="flex size-9 items-center justify-center rounded-sm bg-primary-soft text-primary"><Users aria-hidden className="size-4" /></span>
          <div>
            <h2 className="text-base font-semibold leading-tight text-balance">Membros e permissões</h2>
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
            <h2 className="text-base font-semibold leading-tight text-balance">Cancelamento da assinatura</h2>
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
    </>
  );
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ meta?: string; checkout?: string }>;
}) {
  const query = await searchParams;
  const statusMessage = query.meta ? (statusMessages[query.meta] ?? null) : null;

  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Configurações"
          description="Organização, assinatura, integração com Meta e permissões da equipe."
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

        <Suspense fallback={<div aria-busy="true" className="flex flex-col gap-4">{[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-40 rounded-xl" />)}</div>}>
          <SettingsData statusMessage={statusMessage} />
        </Suspense>
      </div>
    </PageTransition>
  );
}

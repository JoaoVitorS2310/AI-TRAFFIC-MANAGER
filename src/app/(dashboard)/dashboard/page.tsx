import { cache, Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight, Bot, MessageSquareText, Sparkles } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { getDemoDashboardData, DEMO_LABEL } from "@/lib/demo/dashboard";
import { formatCents, formatDate, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { CampaignsTable } from "@/components/dashboard/campaigns-table";
import { AdsRanking } from "@/components/dashboard/ads-ranking";
import { DecisionFeed, FunnelPanel, GeoPanel, MetricTile, SignalHero } from "@/components/dashboard/control-room";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Visão geral" };

const getProfile = cache(async () => {
  const tenant = await requireTenant();
  return prisma.companyProfile.findUnique({
    where: { organizationId: tenant.organizationId },
    select: { id: true, trafficProfile: true },
  });
});

async function ProfileAlert() {
  const profile = await getProfile();
  if (profile) return null;
  return (
    <Alert variant="info" title="Complete o perfil da empresa">
      <span className="flex flex-wrap items-center gap-3">
        Responda sobre ramo, objetivo e cidades para deixar as respostas da IA mais úteis.
        <Button size="sm" variant="outline" asChild>
          <Link href="/boas-vindas">Completar agora</Link>
        </Button>
      </span>
    </Alert>
  );
}

async function BeginnerShortcut() {
  const profile = await getProfile();
  if (profile?.trafficProfile !== "beginner") return null;
  return (
    <div className="ctrl-card flex flex-wrap items-center justify-between gap-3 border-primary/30 bg-primary-soft p-5">
      <div>
        <p className="font-semibold">Comece por aqui</p>
        <p className="mt-1 text-sm text-muted-foreground">Crie sua primeira campanha com ajuda da IA, passo a passo.</p>
      </div>
      <Button asChild>
        <Link href="/central" transitionTypes={["nav-forward"]}>Abrir Central de Campanhas <ArrowUpRight aria-hidden /></Link>
      </Button>
    </div>
  );
}

export default function DashboardPage() {
  const data = getDemoDashboardData();

  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Sua operação, em um olhar"
          description={`Período de ${formatDate(data.period.start)} a ${formatDate(data.period.end)} · métricas de demonstração.`}
          breadcrumb={[{ label: "Painel" }, { label: "Visão geral" }]}
          badge={<Badge variant="warning">{DEMO_LABEL}</Badge>}
          actions={
            <>
              <Button variant="outline" size="sm" asChild>
                <Link href="/ai" transitionTypes={["nav-forward"]}>
                  <Bot aria-hidden /> Analisar com IA
                </Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/chat/assistente" transitionTypes={["nav-forward"]}>
                  <MessageSquareText aria-hidden /> Conversar
                </Link>
              </Button>
            </>
          }
        />

        <Suspense fallback={<div aria-busy="true"><Skeleton className="h-24 rounded-lg" /></div>}>
          <ProfileAlert />
        </Suspense>

        <DemoBanner />

        <Suspense fallback={null}>
          <BeginnerShortcut />
        </Suspense>

        <SignalHero data={data} />

        <section aria-label="Indicadores principais" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricTile
            label="Investimento no período"
            value={formatCents(data.current.spendCents)}
            detail="Total aplicado nos anúncios"
            index={1}
            tone="signal"
            className="xl:col-span-2"
          />
          <MetricTile
            label="Leads recebidos"
            value={formatNumber(data.current.leads)}
            detail="Contatos no período"
            index={2}
          />
          <MetricTile
            label="Custo por lead"
            value={formatCents(data.current.cplCents)}
            detail="Quanto menor, melhor"
            index={3}
            tone="warm"
          />
          <MetricTile
            label="Gasto hoje"
            value={formatCents(data.current.todaySpendCents)}
            detail="Último dia do recorte"
            index={4}
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <FunnelPanel data={data} />
          <GeoPanel data={data} />
        </section>

        <section className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
          <div className="ctrl-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-6">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Campanhas</h2>
                <p className="mt-1 text-sm text-muted-foreground">Clique nos cabeçalhos para ordenar.</p>
              </div>
              <Link href="/campaigns" className="inline-flex items-center gap-1 text-sm text-primary underline underline-offset-4">
                Ver todas <ArrowUpRight aria-hidden className="size-3.5" />
              </Link>
            </div>
            <div className="mt-4">
              {data.campaigns.length === 0 ? (
                <EmptyState
                  icon={Sparkles}
                  title="Nenhuma campanha encontrada"
                  description="Crie sua primeira campanha com ajuda da IA na Central de Campanhas."
                  action={<Button asChild><Link href="/central">Abrir Central de Campanhas</Link></Button>}
                />
              ) : (
                <CampaignsTable campaigns={data.campaigns} />
              )}
            </div>
          </div>
          <DecisionFeed data={data} />
        </section>

        <section className="ctrl-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-6">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Criativos</h2>
              <p className="mt-1 text-sm text-muted-foreground">Ranking por custo por lead.</p>
            </div>
          </div>
          <div className="mt-4"><AdsRanking ads={data.ads} /></div>
        </section>

        <p className="pb-2 text-xs text-muted-foreground">
          Fonte: gerador local de dados fictícios. Nenhuma requisição foi feita à Meta Marketing API.
        </p>
      </div>
    </PageTransition>
  );
}

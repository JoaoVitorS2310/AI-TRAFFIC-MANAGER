import Link from "next/link";
import { ArrowRight, Bot, Coins, MessageSquareText, ScanSearch, Target, Users, Wallet } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { getDemoDashboardData, DEMO_LABEL } from "@/lib/demo/dashboard";
import { formatCents, formatDate, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/section-title";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { GeoChart } from "@/components/dashboard/geo-chart";
import { CampaignsTable } from "@/components/dashboard/campaigns-table";
import { AdsRanking } from "@/components/dashboard/ads-ranking";

export const metadata = { title: "Visão geral" };

export default async function DashboardPage() {
  const tenant = await requireTenant();
  const profile = await prisma.companyProfile.findUnique({
    where: { organizationId: tenant.organizationId },
    select: { id: true },
  });
  const data = getDemoDashboardData();
  const leadsSpark = data.timeseries.slice(-14).map((day) => day.leads);
  const spendSpark = data.timeseries.slice(-14).map((day) => day.spendCents);
  const cplSpark = data.timeseries.slice(-14).map((day) => day.cplCents);

  const ranked = [...data.campaigns].sort((a, b) => a.cplCents - b.cplCents);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const ratio = best && worst ? worst.cplCents / best.cplCents : 0;

  return (
    <PageTransition>
      <div className="flex flex-col gap-8">
        <PageHeader
          title="Visão geral"
          description={`Período de ${formatDate(data.period.start)} a ${formatDate(data.period.end)} · métricas consolidadas da demonstração.`}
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
                <Link href="/chat" transitionTypes={["nav-forward"]}>
                  <MessageSquareText aria-hidden /> Conversar
                </Link>
              </Button>
            </>
          }
        />

        {!profile && (
          <Alert variant="info" title="Complemente o perfil da sua empresa">
            <span className="flex flex-wrap items-center gap-3">
              Respostas sobre ramo, objetivo e cidades ajudam a IA a dar recomendações mais úteis.
              <Button size="sm" variant="outline" asChild>
                <Link href="/boas-vindas">Completar agora</Link>
              </Button>
            </span>
          </Alert>
        )}

        <DemoBanner />

        <div className="grid gap-3 rounded-xl border border-border bg-card/60 p-4 text-xs text-muted-foreground sm:grid-cols-3 sm:items-center">
          <p className="flex items-center gap-2"><ScanSearch aria-hidden className="size-4 text-primary" /> Leitura consolidada dos últimos 30 dias</p>
          <p className="flex items-center gap-2"><span aria-hidden className="size-1.5 rounded-full bg-success" /> Atualizado em {formatDate(data.meta.generatedAt.slice(0, 10))}</p>
          <p className="sm:text-right">Fonte local · nenhuma chamada à Meta Marketing API</p>
        </div>

        <section aria-label="Indicadores principais" className="dash-enter grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard index={0} icon={Wallet} label="Investimento no período" value={formatCents(data.current.spendCents)} variationPct={data.variation.spendPct} hint="vs. período anterior" sparkline={spendSpark} />
          <KpiCard index={1} icon={Users} label="Leads" value={formatNumber(data.current.leads)} variationPct={data.variation.leadsPct} hint="vs. período anterior" sparkline={leadsSpark} />
          <KpiCard index={2} icon={Target} label="Custo por lead" value={formatCents(data.current.cplCents)} variationPct={data.variation.cplPct} lowerIsBetter hint="quanto menor, melhor" sparkline={cplSpark} />
          <KpiCard index={3} icon={Coins} label="Gasto hoje" value={formatCents(data.current.todaySpendCents)} hint="último dia do período" />
        </section>

        {best && worst && (
          <section className="dash-enter atm-deep-panel relative overflow-hidden rounded-xl p-5 shadow-sm sm:p-6" style={{ "--dash-index": 1 } as React.CSSProperties}>
            <div aria-hidden className="atm-glow -right-16 -top-24 h-72 w-72 opacity-30" />
            <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-sky">
                  <Bot aria-hidden className="size-4" /> Leitura rápida
                  <span aria-hidden className="atm-live-dot ml-1 size-1.5 rounded-full bg-sky" />
                </div>
                <p className="atm-count mt-3 text-lg font-semibold leading-snug tracking-tight text-deep-ink">
                  {worst.name} custou {ratio.toFixed(2).replace(".", ",")}x mais por lead que {best.name}.
                </p>
                <p className="mt-2 text-sm text-deep-muted">
                  Evidência: {formatCents(worst.cplCents)} contra {formatCents(best.cplCents)}. Esta é uma
                  diferença observada nos dados de demonstração, não uma recomendação aplicada.
                </p>
              </div>
              <Button asChild className="shrink-0 self-start bg-sky text-sky-ink hover:bg-sky/90 lg:self-center">
                <Link href="/ai" transitionTypes={["nav-forward"]}>
                  Ver diagnóstico <ArrowRight aria-hidden />
                </Link>
              </Button>
            </div>
          </section>
        )}

        <section className="dash-enter flex flex-col gap-4" style={{ "--dash-index": 2 } as React.CSSProperties}>
          <SectionTitle index="01" title="Evolução e distribuição" description="Duas leituras do mesmo período: tendência temporal e origem dos leads." />
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="atm-surface atm-lift lg:col-span-2">
              <CardHeader className="flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>Evolução: investimento e leads</CardTitle>
                  <CardDescription>Últimos 30 dias · dois eixos, mesma escala temporal</CardDescription>
                </div>
                <Badge variant="outline" className="shrink-0">30 dias</Badge>
              </CardHeader>
              <CardContent>
                <TrendChart data={data.timeseries} />
              </CardContent>
            </Card>
            <Card className="atm-surface atm-lift">
              <CardHeader>
                <CardTitle>Distribuição geográfica</CardTitle>
                <CardDescription>Leads por localização</CardDescription>
              </CardHeader>
              <CardContent>
                <GeoChart data={data.geo} />
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="campanhas" className="dash-enter flex scroll-mt-24 flex-col gap-4" style={{ "--dash-index": 3 } as React.CSSProperties}>
          <SectionTitle index="02" title="Desempenho das campanhas" description={`Clique nos cabeçalhos para ordenar · ${DEMO_LABEL}`} />
          <CampaignsTable campaigns={data.campaigns} />
        </section>

        <section className="dash-enter flex flex-col gap-4" style={{ "--dash-index": 4 } as React.CSSProperties}>
          <SectionTitle index="03" title="Melhores e piores anúncios" description="Ranking por custo por lead, com o mesmo recorte de período." />
          <AdsRanking ads={data.ads} />
        </section>

        <p className="pb-2 text-xs text-muted-foreground">
          Fonte: gerador local de dados fictícios. Nenhuma requisição foi feita à Meta Marketing API.
        </p>
      </div>
    </PageTransition>
  );
}

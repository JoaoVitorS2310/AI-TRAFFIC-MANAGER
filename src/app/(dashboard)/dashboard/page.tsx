import Link from "next/link";
import { Coins, Target, Users, Wallet } from "lucide-react";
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

  return (
    <PageTransition>
      <div className="flex flex-col gap-8">
        <PageHeader
          title="Visão geral"
          description={`Período de ${formatDate(data.period.start)} a ${formatDate(data.period.end)} · métricas consolidadas da demonstração.`}
          breadcrumb={[{ label: "Painel" }, { label: "Visão geral" }]}
          badge={<Badge variant="warning">{DEMO_LABEL}</Badge>}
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

        <section aria-label="Indicadores principais" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard index={0} icon={Wallet} label="Investimento no período" value={formatCents(data.current.spendCents)} variationPct={data.variation.spendPct} hint="vs. período anterior" sparkline={spendSpark} />
          <KpiCard index={1} icon={Users} label="Leads" value={formatNumber(data.current.leads)} variationPct={data.variation.leadsPct} hint="vs. período anterior" sparkline={leadsSpark} />
          <KpiCard index={2} icon={Target} label="Custo por lead" value={formatCents(data.current.cplCents)} variationPct={data.variation.cplPct} lowerIsBetter hint="quanto menor, melhor" sparkline={cplSpark} />
          <KpiCard index={3} icon={Coins} label="Gasto hoje" value={formatCents(data.current.todaySpendCents)} hint="último dia do período" />
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <Card className="transition-shadow duration-200 hover:shadow-md lg:col-span-2">
            <CardHeader>
              <CardTitle>Evolução: investimento e leads</CardTitle>
              <CardDescription>Últimos 30 dias · dois eixos, mesma escala temporal</CardDescription>
            </CardHeader>
            <CardContent>
              <TrendChart data={data.timeseries} />
            </CardContent>
          </Card>
          <Card className="transition-shadow duration-200 hover:shadow-md">
            <CardHeader>
              <CardTitle>Distribuição geográfica</CardTitle>
              <CardDescription>Leads por localização</CardDescription>
            </CardHeader>
            <CardContent>
              <GeoChart data={data.geo} />
            </CardContent>
          </Card>
        </section>

        <section id="campanhas" className="flex scroll-mt-24 flex-col gap-4">
          <SectionTitle title="Desempenho das campanhas" description={`Clique nos cabeçalhos para ordenar · ${DEMO_LABEL}`} />
          <CampaignsTable campaigns={data.campaigns} />
        </section>

        <section className="flex flex-col gap-4">
          <SectionTitle title="Melhores e piores anúncios" description="Ranking por custo por lead" />
          <AdsRanking ads={data.ads} />
        </section>

        <p className="pb-2 text-xs text-muted-foreground">
          Fonte: gerador local de dados fictícios. Nenhuma requisição foi feita à Meta Marketing API.
        </p>
      </div>
    </PageTransition>
  );
}

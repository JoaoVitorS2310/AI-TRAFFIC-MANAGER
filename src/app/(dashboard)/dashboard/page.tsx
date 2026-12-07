import { getDemoDashboardData, DEMO_LABEL } from "@/lib/demo/dashboard";
import { formatCents, formatDate, formatNumber } from "@/lib/format";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { GeoChart } from "@/components/dashboard/geo-chart";
import { CampaignsTable } from "@/components/dashboard/campaigns-table";
import { AdsRanking } from "@/components/dashboard/ads-ranking";

export const metadata = { title: "Visão geral" };

export default function DashboardPage() {
  const data = getDemoDashboardData();

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Visão geral</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Período de {formatDate(data.period.start)} a {formatDate(data.period.end)} ·{" "}
            <span className="font-medium text-foreground">{DEMO_LABEL}</span>
          </p>
        </div>
        <span className="rounded-full border border-warning/50 bg-warning/10 px-3 py-1 text-xs font-semibold text-warning">
          {DEMO_LABEL}
        </span>
      </header>

      <DemoBanner />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Investimento no período"
          value={formatCents(data.current.spendCents)}
          variationPct={data.variation.spendPct}
          hint="vs. período anterior"
        />
        <KpiCard
          label="Leads"
          value={formatNumber(data.current.leads)}
          variationPct={data.variation.leadsPct}
          hint="vs. período anterior"
        />
        <KpiCard
          label="Custo por lead"
          value={formatCents(data.current.cplCents)}
          variationPct={data.variation.cplPct}
          lowerIsBetter
          hint="quanto menor, melhor"
        />
        <KpiCard label="Gasto hoje" value={formatCents(data.current.todaySpendCents)} hint="último dia do período" />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <h2 className="font-semibold">Evolução: investimento e leads</h2>
          <p className="mt-1 text-sm text-muted-foreground">Últimos 30 dias · dados de demonstração</p>
          <div className="mt-4">
            <TrendChart data={data.timeseries} />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold">Distribuição geográfica</h2>
          <p className="mt-1 text-sm text-muted-foreground">Leads por localização</p>
          <div className="mt-4">
            <GeoChart data={data.geo} />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">Desempenho das campanhas</h2>
          <p className="text-sm text-muted-foreground">Ordenado por nome · {DEMO_LABEL}</p>
        </div>
        <CampaignsTable campaigns={data.campaigns} />
      </section>

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">Melhores e piores anúncios</h2>
          <p className="text-sm text-muted-foreground">Ranking por custo por lead · {DEMO_LABEL}</p>
        </div>
        <AdsRanking ads={data.ads} />
      </section>

      <p className="pb-4 text-xs text-muted-foreground">
        Fonte: gerador local de dados fictícios (<code>src/lib/demo/dashboard.ts</code>). Nenhuma
        requisição foi feita à Meta Marketing API. A integração real virá na Etapa 6.
      </p>
    </div>
  );
}

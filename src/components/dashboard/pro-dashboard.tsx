import type { CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Eye,
  Gauge,
  Handshake,
  Info,
  Minus,
  MousePointer2,
  MousePointerClick,
  Settings2,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { formatCents, formatDate, formatNumber, formatPercent } from "@/lib/format";
import type { DashboardData } from "@/lib/demo/dashboard";
import { CampaignsTable } from "@/components/dashboard/campaigns-table";
import { Term, type GlossaryTerm } from "@/components/dashboard/plain-language";
import { CampaignTools } from "@/components/dashboard/pro-metrics";

/** Uma única entrada curta por bloco, já desligada por prefers-reduced-motion. */
function step(index: number): CSSProperties {
  return { "--ctrl-step": index } as CSSProperties;
}

function Variation({
  pct,
  lowerIsBetter = false,
  judge = true,
}: {
  pct: number;
  lowerIsBetter?: boolean;
  judge?: boolean;
}) {
  const rounded = Math.abs(pct).toFixed(1).replace(".", ",");
  const direction = pct > 0 ? "alta" : pct < 0 ? "queda" : "estabilidade";
  const improved = lowerIsBetter ? pct < 0 : pct > 0;
  const tone = !judge || pct === 0 ? "text-muted-foreground" : improved ? "text-success" : "text-destructive";
  const Icon = pct > 0 ? ArrowUpRight : pct < 0 ? ArrowDownRight : Minus;

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${tone}`}
      aria-label={`${direction} de ${rounded}% contra o período anterior`}
    >
      <Icon aria-hidden className="size-3.5" />
      {pct > 0 ? "+" : pct < 0 ? "-" : ""}
      {rounded}%
    </span>
  );
}

type Kpi = {
  id: string;
  label: string;
  term: GlossaryTerm;
  value: string;
  icon: LucideIcon;
  variation?: number;
  lowerIsBetter?: boolean;
  judge?: boolean;
};

function KpiCard({ kpi }: { kpi: Kpi }) {
  const Icon = kpi.icon;
  return (
    <article className="ctrl-card atm-surface flex min-h-28 flex-col justify-between gap-3 p-4 shadow-[var(--atm-shadow-sm)] sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          <Term term={kpi.term}>{kpi.label}</Term>
        </p>
        <Icon aria-hidden className="size-4 shrink-0 text-primary" />
      </div>
      <p className="ctrl-number text-xl leading-none sm:text-2xl">{kpi.value}</p>
      <div className="flex min-h-4 items-center">
        {kpi.variation === undefined ? (
          <span className="text-[11px] text-muted-foreground">Sem base anterior</span>
        ) : (
          <Variation pct={kpi.variation} lowerIsBetter={kpi.lowerIsBetter} judge={kpi.judge} />
        )}
      </div>
    </article>
  );
}

function ComparisonTable({ data }: { data: DashboardData }) {
  const rows: {
    label: string;
    term: GlossaryTerm;
    current: string;
    previous: string;
    pct: number;
    lowerIsBetter?: boolean;
    judge?: boolean;
  }[] = [
    {
      label: "Gasto",
      term: "investimento",
      current: formatCents(data.current.spendCents),
      previous: formatCents(data.previous.spendCents),
      pct: data.variation.spendPct,
      judge: false,
    },
    {
      label: "Conversas",
      term: "conversas",
      current: formatNumber(data.current.leads),
      previous: formatNumber(data.previous.leads),
      pct: data.variation.leadsPct,
    },
    {
      label: "Custo por conversa",
      term: "custo por conversa",
      current: formatCents(data.current.cplCents),
      previous: formatCents(data.previous.cplCents),
      pct: data.variation.cplPct,
      lowerIsBetter: true,
    },
  ];

  return (
    <section aria-labelledby="pro-comparison-title" className="ctrl-card atm-surface ctrl-enter p-5 sm:p-6" style={step(2)}>
      <h2 id="pro-comparison-title" className="text-base font-semibold sm:text-lg">
        Comparação com o período anterior
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        <Term term="período anterior">Período anterior</Term>: os 30 dias antes deste recorte.
      </p>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[30rem] text-sm">
          <caption className="sr-only">Valores atuais, anteriores e variação de gasto, conversas e custo por conversa.</caption>
          <thead className="border-b border-border bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 text-left font-medium">
                Métrica
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Atual
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Anterior
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Variação
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row" className="px-4 py-3 text-left font-medium">
                  <Term term={row.term}>{row.label}</Term>
                </th>
                <td className="px-4 py-3 text-right tabular-nums">{row.current}</td>
                <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{row.previous}</td>
                <td className="px-4 py-3 text-right">
                  <Variation pct={row.pct} lowerIsBetter={row.lowerIsBetter} judge={row.judge} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function NotAvailable() {
  const items = [
    {
      label: "Alcance",
      description: (
        <>
          Não está na fonte atual: há apenas <Term term="impressões">impressões</Term> (aparições), que podem se repetir
          para a mesma pessoa.
        </>
      ),
    },
    {
      label: "Frequência",
      description: <>Não está na fonte atual: a média de aparições por pessoa exigiria dados de pessoas únicas.</>,
    },
    {
      label: "CPA — custo por aquisição",
      description: (
        <>
          Não está na fonte atual: a fonte registra <Term term="conversas">conversas</Term> por contato, sem valor de
          venda ou aquisição.
        </>
      ),
    },
    {
      label: "ROAS — retorno sobre gasto",
      description: <>Não está na fonte atual: não há receita na fonte, somente gasto e contatos.</>,
    },
    {
      label: "Conversões por tipo",
      description: (
        <>
          Não está na fonte atual: as <Term term="conversas">conversas</Term> vêm apenas como total, sem separar chamada,
          mensagem ou formulário.
        </>
      ),
    },
  ];

  return (
    <section aria-labelledby="pro-unavailable-title" className="ctrl-card ctrl-enter p-5 sm:p-6" style={step(4)}>
      <div className="flex items-start gap-3">
        <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        <div>
          <h2 id="pro-unavailable-title" className="text-base font-semibold sm:text-lg">
            Não disponível neste recorte
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">A fonte atual não contém estes números. Nada é estimado.</p>
        </div>
      </div>
      <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.label} className="rounded-xl border border-border bg-muted/40 p-4">
            <dt className="text-sm font-semibold">{item.label}</dt>
            <dd className="mt-2 text-xs leading-relaxed text-muted-foreground">{item.description}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Painel denso para quem já trabalha com tráfego: dados primeiro, sem tutorial. */
export function ProDashboard({ data }: { data: DashboardData }) {
  const periodLabel =
    data.period.start === data.period.end
      ? formatDate(data.period.start)
      : `${formatDate(data.period.start)} a ${formatDate(data.period.end)}`;

  const impressions = data.timeseries.reduce((sum, day) => sum + day.impressions, 0);
  const clicks = data.timeseries.reduce((sum, day) => sum + day.clicks, 0);
  const ctr = impressions > 0 ? clicks / impressions : 0;
  // CPM em centavos: gasto (centavos) / impressões * 1.000.
  const cpmCents = impressions > 0 ? Math.round((data.current.spendCents * 1000) / impressions) : 0;

  const kpis: Kpi[] = [
    {
      id: "spend",
      label: "Gasto",
      term: "investimento",
      value: formatCents(data.current.spendCents),
      variation: data.variation.spendPct,
      judge: false,
      icon: Wallet,
    },
    { id: "impressions", label: "Impressões", term: "impressões", value: formatNumber(impressions), icon: Eye },
    { id: "clicks", label: "Cliques", term: "cliques", value: formatNumber(clicks), icon: MousePointer2 },
    {
      id: "cpl",
      label: "CPL",
      term: "CPL",
      value: formatCents(data.current.cplCents),
      variation: data.variation.cplPct,
      lowerIsBetter: true,
      icon: Handshake,
    },
    { id: "ctr", label: "CTR", term: "CTR", value: formatPercent(ctr), icon: MousePointerClick },
    { id: "cpm", label: "CPM", term: "CPM", value: formatCents(cpmCents), icon: Gauge },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header
        className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4 ctrl-enter"
        style={step(0)}
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Visão profissional</h1>
          <p className="mt-1 text-sm text-muted-foreground">{periodLabel} · últimos 30 dias</p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-[var(--ai-soft)] px-3 py-1 text-xs font-medium text-[var(--ai-text)]">
            <Sparkles aria-hidden className="size-3.5" /> Modo profissional · métricas completas
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="rounded-full bg-secondary px-2.5 py-1 text-[10px] font-semibold tracking-wide text-secondary-foreground"
            title="Dados fictícios gerados localmente; nenhuma chamada à Meta Marketing API."
          >
            {data.meta.label}
          </span>
          <Link
            href="/settings"
            aria-label="Trocar o modo de visualização nas configurações"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-strong bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Settings2 aria-hidden className="size-3.5" />
            Trocar modo
          </Link>
        </div>
      </header>

      <section aria-labelledby="pro-kpis-title" className="ctrl-enter" style={step(1)}>
        <h2 id="pro-kpis-title" className="sr-only">
          Indicadores do período
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {kpis.map((kpi) => (
            <KpiCard key={kpi.id} kpi={kpi} />
          ))}
        </div>
      </section>

      <ComparisonTable data={data} />

      <section aria-labelledby="pro-campaigns-title" className="ctrl-enter" style={step(3)}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="pro-campaigns-title" className="text-base font-semibold sm:text-lg">
              Campanhas
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Período fixo de 30 dias. Ordene pela coluna desejada na tabela.
            </p>
          </div>
          <CampaignTools campaigns={data.campaigns} />
        </div>
        <div className="mt-5">
          <CampaignsTable campaigns={data.campaigns} />
        </div>
      </section>

      <NotAvailable />

      <section
        aria-labelledby="pro-copilot-title"
        className="ctrl-card atm-surface ctrl-enter flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6"
        style={step(5)}
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"
          >
            <Sparkles className="size-4" />
          </span>
          <div>
            <h2 id="pro-copilot-title" className="text-base font-semibold">
              Copiloto de IA
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Perguntas sobre estes números, sem aplicar mudanças.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/ai"
            aria-label="Abrir diagnóstico de IA"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-[var(--atm-shadow-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Ver diagnóstico
            <ArrowUpRight aria-hidden className="size-3.5" />
          </Link>
          <Link
            href="/chat/assistente"
            aria-label="Abrir assistente de IA"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-strong bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Perguntar
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}

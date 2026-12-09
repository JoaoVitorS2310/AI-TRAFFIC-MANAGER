import Link from "next/link";
import { ArrowUpRight, Sparkles, Target } from "lucide-react";
import { formatCents, formatNumber, formatPercent } from "@/lib/format";
import type { DashboardData } from "@/lib/demo/dashboard";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { GeoChart } from "@/components/dashboard/geo-chart";

export function SignalHero({ data }: { data: DashboardData }) {
  const leadsVariation = data.variation.leadsPct / 100;
  return (
    <section className="ctrl-enter grid gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-[1.55fr_1fr]" style={{ "--ctrl-step": 0 } as React.CSSProperties}>
      <div className="ctrl-hero relative p-6 sm:p-8">
        <div aria-hidden className="ctrl-grid-lines pointer-events-none absolute inset-0" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <span className="ctrl-signal" aria-hidden />
            <span className="text-sm text-muted-foreground">Leitura ao vivo · {data.period.start.slice(5)} a {data.period.end.slice(5)}</span>
          </div>
          <p className="ctrl-kicker mt-6">Investimento no período</p>
          <p className="ctrl-number mt-1 text-5xl sm:text-6xl">{formatCents(data.current.spendCents)}</p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className={leadsVariation >= 0 ? "text-success" : "text-destructive"}>
              {leadsVariation >= 0 ? "+" : ""}{formatPercent(leadsVariation)}
            </span>
            <span className="text-muted-foreground">em leads contra o período anterior</span>
          </p>
        </div>
        <div className="relative mt-6"><TrendChart data={data.timeseries} /></div>
      </div>

      <div className="ctrl-deep flex flex-col justify-between gap-6 p-6 sm:p-8">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs text-deep-ink">
            <Sparkles aria-hidden className="size-3" /> Próxima decisão
          </span>
          <p className="ctrl-number mt-5 text-3xl text-deep-ink">{formatNumber(data.current.leads)} leads</p>
          <p className="mt-2 text-sm leading-relaxed text-deep-muted">
            O custo médio por lead é {formatCents(data.current.cplCents).replace("R$ ", "R$ ")}. Veja o que a IA encontrou antes de mexer no orçamento.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/ai" className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-transform hover:-translate-y-0.5">
            Ver diagnóstico <ArrowUpRight aria-hidden className="size-4" />
          </Link>
          <Link href="/chat" className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 px-5 text-sm text-deep-ink transition-colors hover:bg-white/10">
            Perguntar à IA
          </Link>
        </div>
      </div>
    </section>
  );
}

export function MetricTile({
  label,
  value,
  detail,
  index,
  tone = "default",
  className = "",
}: {
  label: string;
  value: string;
  detail: string;
  index: number;
  tone?: "default" | "signal" | "warm";
  className?: string;
}) {
  return (
    <div
      className={`ctrl-card ctrl-card-lift ctrl-enter flex min-h-32 flex-col justify-between p-5 ${className}`}
      style={{ "--ctrl-step": index + 1 } as React.CSSProperties}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        {tone === "signal" && <span aria-hidden className="ctrl-signal mt-1 size-1.5" />}
        {tone === "warm" && <span aria-hidden className="mt-1 size-1.5 rounded-full bg-accent" />}
      </div>
      <p className="ctrl-number mt-4 text-3xl">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

export function FunnelPanel({ data }: { data: DashboardData }) {
  const totalImpressions = data.campaigns.reduce((sum, item) => sum + item.impressions, 0);
  const totalClicks = data.campaigns.reduce((sum, item) => sum + item.clicks, 0);
  const leads = data.current.leads;
  const stages = [
    { label: "Impressões", value: totalImpressions, color: "var(--chart-3)" },
    { label: "Cliques", value: totalClicks, color: "var(--chart-2)" },
    { label: "Leads", value: leads, color: "var(--primary)" },
  ];
  const top = Math.max(...stages.map((stage) => stage.value), 1);

  return (
    <div className="ctrl-card ctrl-enter p-6" style={{ "--ctrl-step": 5 } as React.CSSProperties}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Para onde foi o dinheiro</h2>
          <p className="mt-1 text-sm text-muted-foreground">Do alcance ao lead, no mesmo recorte.</p>
        </div>
        <Target aria-hidden className="size-5 text-accent" />
      </div>
      <div className="mt-6 flex flex-col gap-5">
        {stages.map((stage, index) => (
          <div key={stage.label} className="ctrl-funnel-row">
            <span className="text-sm text-muted-foreground">{stage.label}</span>
            <div className="ctrl-funnel-bar">
              <span style={{ width: `${Math.max(3, (stage.value / top) * 100)}%`, background: stage.color }} />
            </div>
            <span className="text-right text-sm font-medium tabular-nums">{formatNumber(stage.value)}</span>
            {index < stages.length - 1 && <span className="sr-only">convertem em {stages[index + 1].label}</span>}
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-4 text-sm">
        <span className="text-muted-foreground">CTR <strong className="ml-1 text-foreground">{formatPercent(totalClicks / Math.max(totalImpressions, 1))}</strong></span>
        <span className="text-muted-foreground">CPL <strong className="ml-1 text-foreground">{formatCents(data.current.cplCents)}</strong></span>
      </div>
    </div>
  );
}

export function DecisionFeed({ data }: { data: DashboardData }) {
  const ranked = [...data.campaigns].sort((a, b) => a.cplCents - b.cplCents);
  return (
    <div className="ctrl-card ctrl-enter p-6" style={{ "--ctrl-step": 6 } as React.CSSProperties}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">O que merece atenção</h2>
          <p className="mt-1 text-sm text-muted-foreground">Evidência antes de qualquer recomendação.</p>
        </div>
        <Link href="/optimizations" className="text-sm text-primary underline underline-offset-4">Ver propostas</Link>
      </div>
      <ul className="mt-5 flex flex-col gap-3">
        {ranked.slice(0, 3).map((campaign, index) => (
          <li key={campaign.id} className="flex items-start gap-3 rounded-xl bg-muted p-4">
            <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: index === 0 ? "var(--primary)" : index === 1 ? "var(--accent)" : "var(--chart-3)" }} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{campaign.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatCents(campaign.cplCents)} por lead · {formatNumber(campaign.leads)} leads
              </p>
            </div>
            <span className="shrink-0 text-xs text-muted-foreground">{index === 0 ? "melhor" : index === ranked.length - 1 ? "revisar" : "estável"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function GeoPanel({ data }: { data: DashboardData }) {
  return (
    <div className="ctrl-card ctrl-enter p-6" style={{ "--ctrl-step": 7 } as React.CSSProperties}>
      <h2 className="text-lg font-semibold tracking-tight">Onde os leads estão</h2>
      <p className="mt-1 text-sm text-muted-foreground">Distribuição por localização.</p>
      <div className="mt-4"><GeoChart data={data.geo} /></div>
    </div>
  );
}

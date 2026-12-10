"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { DEMO_LABEL } from "@/lib/demo/dashboard";
import { formatCents, formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

const RANGES = [
  { key: "1d", label: "1 dia", days: 1 },
  { key: "7d", label: "1 semana", days: 7 },
  { key: "15d", label: "15 dias", days: 15 },
  { key: "30d", label: "1 mês", days: 30 },
  { key: "60d", label: "2 meses", days: 60 },
  { key: "90d", label: "3 meses", days: 90 },
  { key: "180d", label: "6 meses", days: 180 },
] as const;

type Point = {
  label: string;
  spendCents: number;
  leads: number;
  cplCents: number;
  impressions: number;
  clicks: number;
};

function seeded(i: number, seed: number) {
  const x = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function buildSeries(days: number, seed: number, endDate: Date = new Date()): Point[] {
  const count = days <= 7 ? days : days <= 30 ? 30 : days <= 60 ? 30 : days <= 90 ? 30 : 24;
  const step = days / count;
  const today = endDate;
  const out: Point[] = [];
  for (let i = 0; i < count; i++) {
    const dayOffset = Math.round((count - 1 - i) * step);
    const date = new Date(today);
    date.setDate(today.getDate() - dayOffset);
    const wave = 0.82 + 0.26 * Math.sin((i / count) * Math.PI * 2 + seed) + seeded(i, seed) * 0.14;
    const spendCents = Math.round(145000 * wave * step);
    const cplCents = Math.round(4800 + 1200 * (1 - wave) + seeded(i, seed + 3) * 900);
    const leads = Math.max(1, Math.round(spendCents / cplCents));
    const impressions = Math.round(spendCents / 22 * (0.9 + seeded(i, seed + 7) * 0.2));
    const clicks = Math.round(impressions * (0.012 + seeded(i, seed + 11) * 0.006));
    out.push({
      label: date.toLocaleDateString("pt-BR", days <= 7 ? { weekday: "short" } : { day: "2-digit", month: "short" }),
      spendCents,
      leads,
      cplCents: Math.round(spendCents / leads),
      impressions,
      clicks,
    });
  }
  return out;
}

function Metric({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "good" | "bad" }) {
  return (
    <Card className="atm-surface atm-lift">
      <CardContent className="flex flex-col gap-2 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
        <p className="text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
        {hint && (
          <p className={cn("text-xs", tone === "good" ? "text-success" : tone === "bad" ? "text-destructive" : "text-muted-foreground")}>
            {hint}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function DistributionCard({
  title,
  items,
  suffix = "%",
}: {
  title: string;
  items: Array<{ name: string; value: number; color?: string }>;
  suffix?: string;
}) {
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <Card className="atm-surface">
      <CardHeader className="pb-2"><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-3">
        {items.map((item) => (
          <div key={item.name} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium">{item.name}</span>
              <span className="tabular-nums text-muted-foreground">{item.value}{suffix}</span>
            </div>
            <span className="block h-2 w-full overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full"
                style={{ width: `${(item.value / max) * 100}%`, background: item.color ?? "var(--chart-1)" }}
              />
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function AnalyticsView({ showAudience = false, startDate }: { showAudience?: boolean; startDate?: string }) {
  const [rangeKey, setRangeKey] = useState<string>("30d");
  const todayIso = new Date().toISOString().slice(0, 10);
  const firstDay = startDate ? startDate.slice(0, 10) : todayIso;
  const [customFrom, setCustomFrom] = useState(firstDay);
  const [customTo, setCustomTo] = useState(todayIso);
  const [appliedRange, setAppliedRange] = useState<{ from: string; to: string } | null>(null);
  const range = RANGES.find((item) => item.key === rangeKey) ?? RANGES[3];

  const data = useMemo(() => {
    if (appliedRange) {
      const from = new Date(`${appliedRange.from}T00:00:00`);
      const to = new Date(`${appliedRange.to}T00:00:00`);
      if (!Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime()) && to >= from) {
        const days = Math.max(1, Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1);
        return buildSeries(days, 5, to);
      }
    }
    return buildSeries(range.days, 5);
  }, [range.days, appliedRange]);

  const periodLabel = appliedRange
    ? `${new Date(`${appliedRange.from}T00:00:00`).toLocaleDateString("pt-BR")} a ${new Date(`${appliedRange.to}T00:00:00`).toLocaleDateString("pt-BR")}`
    : range.label.toLowerCase();

  const totals = useMemo(() => {
    const spendCents = data.reduce((sum, point) => sum + point.spendCents, 0);
    const leads = data.reduce((sum, point) => sum + point.leads, 0);
    const impressions = data.reduce((sum, point) => sum + point.impressions, 0);
    const clicks = data.reduce((sum, point) => sum + point.clicks, 0);
    return {
      spendCents,
      leads,
      impressions,
      clicks,
      cplCents: leads ? Math.round(spendCents / leads) : 0,
      cpcCents: clicks ? Math.round(spendCents / clicks) : 0,
      ctr: impressions ? clicks / impressions : 0,
    };
  }, [data]);

  const campaigns = useMemo(() => {
    const names = ["Captação · Goiânia", "Especialidades · Conversão", "Retargeting WhatsApp"];
    const shares = [0.46, 0.31, 0.23];
    return names.map((name, index) => {
      const spendCents = Math.round(totals.spendCents * shares[index]);
      const leads = Math.round(totals.leads * shares[index] * (index === 2 ? 1.12 : index === 1 ? 0.94 : 1));
      return { name, spendCents, leads, cplCents: leads ? Math.round(spendCents / leads) : 0, share: shares[index] };
    });
  }, [totals]);

  const maxCpl = Math.max(...campaigns.map((campaign) => campaign.cplCents), 1);

  const cities = useMemo(() => {
    const data = [
      { name: "Goiânia, GO", share: 0.42 },
      { name: "São Paulo, SP", share: 0.25 },
      { name: "Belo Horizonte, MG", share: 0.18 },
      { name: "Salvador, BA", share: 0.15 },
    ];
    return data.map((city) => ({
      ...city,
      leads: Math.round(totals.leads * city.share),
      spendCents: Math.round(totals.spendCents * city.share),
    }));
  }, [totals]);

  const gender = [
    { name: "Mulheres", value: 58, color: "var(--chart-2)" },
    { name: "Homens", value: 42, color: "var(--chart-1)" },
  ];
  const age = [
    { name: "18 a 24 anos", value: 24, color: "var(--chart-1)" },
    { name: "25 a 34 anos", value: 38, color: "var(--chart-2)" },
    { name: "35 a 44 anos", value: 26, color: "var(--chart-3)" },
    { name: "45 anos ou mais", value: 12, color: "var(--muted-foreground)" },
  ];
  const audience = [
    { name: "Saúde e bem-estar", value: 34 },
    { name: "Beleza e cuidados", value: 26 },
    { name: "Exames e diagnósticos", value: 21 },
    { name: "Agendamento online", value: 19 },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tráfego pago"
        description={`Investimento, leads e eficiência das campanhas · ${DEMO_LABEL.toLowerCase()}.`}
        breadcrumb={[{ label: "Painel" }, { label: "Tráfego pago" }]}
        badge={<Badge variant="warning">{DEMO_LABEL}</Badge>}
        actions={
          <div className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-border bg-muted p-1" role="group" aria-label="Período do relatório">
            {RANGES.map((item) => (
              <Button
                key={item.key}
                type="button"
                size="sm"
                variant={rangeKey === item.key ? "default" : "ghost"}
                aria-pressed={rangeKey === item.key}
                onClick={() => { setRangeKey(item.key); setAppliedRange(null); }}
                className="h-8 shrink-0 whitespace-nowrap px-3"
              >
                {item.label}
              </Button>
            ))}
          </div>
        }
      />

      <div className="ctrl-card flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium">Escolha um período livre</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Disponível desde {new Date(`${firstDay}T00:00:00`).toLocaleDateString("pt-BR")} (primeiro dia da conta) até hoje.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            De
            <Input
              type="date"
              value={customFrom}
              min={firstDay}
              max={customTo}
              onChange={(event) => setCustomFrom(event.target.value)}
              className="w-40"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            Até
            <Input
              type="date"
              value={customTo}
              min={customFrom}
              max={todayIso}
              onChange={(event) => setCustomTo(event.target.value)}
              className="w-40"
            />
          </label>
          <Button
            type="button"
            onClick={() => setAppliedRange({ from: customFrom, to: customTo })}
            disabled={!customFrom || !customTo || customFrom > customTo}
          >
            Ver período
          </Button>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Metric label="Investimento" value={formatCents(totals.spendCents)} hint={`${periodLabel} · valores ${DEMO_LABEL.toLowerCase()}`} />
        <Metric label="Leads" value={formatNumber(totals.leads)} hint="contatos recebidos no período" tone="good" />
        <Metric label="CPL médio" value={formatCents(totals.cplCents)} hint="custo por lead" />
        <Metric label="Cliques" value={formatNumber(totals.clicks)} hint="cliques nos anúncios" />
        <Metric label="CPC" value={formatCents(totals.cpcCents)} hint="custo por clique" />
        <Metric label="CTR" value={formatPercent(totals.ctr)} hint="cliques por impressão" tone="good" />
      </section>

      <Card className="atm-surface">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Investimento e leads</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Evolução diária · {periodLabel}</p>
          </div>
          <Badge variant="outline">{appliedRange ? "Período livre" : range.label}</Badge>
        </CardHeader>
        <CardContent>
          <div className="h-80 w-full" role="img" aria-label="Gráfico de investimento e leads no período selecionado">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="atm-atm-spend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
                <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
                <YAxis yAxisId="left" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} tickLine={false} axisLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} width={28} />
                <Tooltip
                  cursor={{ stroke: "var(--border-strong)", strokeDasharray: "3 3" }}
                  contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: "0.75rem", color: "var(--foreground)", fontSize: 12 }}
                  formatter={(value, name) => [name === "Investimento" ? formatCents(Number(value)) : formatNumber(Number(value)), name]}
                />
                <Area yAxisId="left" type="monotone" dataKey="spendCents" name="Investimento" stroke="var(--chart-1)" fill="url(#atm-atm-spend)" strokeWidth={2} />
                <Line yAxisId="right" type="monotone" dataKey="leads" name="Leads" stroke="var(--chart-2)" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-chart-1" /> Investimento</span>
            <span className="inline-flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-chart-2" /> Leads</span>
          </div>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-4">
        <h2 className="atm-display text-2xl">Desempenho por campanha</h2>
        <Card className="atm-surface">
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr><th scope="col" className="py-3 font-medium">Campanha</th><th scope="col" className="py-3 font-medium">Investimento</th><th scope="col" className="py-3 font-medium">Leads</th><th scope="col" className="py-3 font-medium">CPL</th><th scope="col" className="py-3 font-medium">Participação</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {campaigns.map((campaign) => (
                  <tr key={campaign.name} className="transition-colors hover:-translate-y-px">
                    <th scope="row" className="py-3 text-left font-medium">{campaign.name}</th>
                    <td className="py-3 tabular-nums">{formatCents(campaign.spendCents)}</td>
                    <td className="py-3 tabular-nums">{formatNumber(campaign.leads)}</td>
                    <td className="py-3 font-semibold tabular-nums">{formatCents(campaign.cplCents)}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <span className="block h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                          <span className="block h-full rounded-full bg-primary" style={{ width: `${campaign.share * 100}%` }} />
                        </span>
                        <span className="text-xs tabular-nums text-muted-foreground">{Math.round(campaign.share * 100)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="atm-display text-2xl">Qualidade por campanha</h2>
        <Card className="atm-surface">
          <CardHeader className="pb-2"><CardTitle>CPL por campanha</CardTitle></CardHeader>
          <CardContent className="h-56 w-full" role="img" aria-label="Gráfico de custo por lead em cada campanha">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={campaigns} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="3 4" />
                <XAxis type="number" tickFormatter={(value: number) => `${Math.round(value / 100)}`} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={150} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => formatCents(Number(value))} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: "0.75rem", fontSize: 12 }} />
                <Bar dataKey="cplCents" name="CPL" fill="var(--chart-1)" radius={[0, 6, 6, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <p className="text-xs text-muted-foreground">
          Intervalo de referência: {Math.min(...campaigns.map((campaign) => campaign.cplCents))} a {maxCpl} centavos por lead. Dados ilustrativos, não lidos da Meta Ads.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="atm-display text-2xl">Origem dos leads por cidade</h2>
        <Card className="atm-surface">
          <CardContent className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr><th scope="col" className="py-3 font-medium">Cidade</th><th scope="col" className="py-3 font-medium">Leads</th><th scope="col" className="py-3 font-medium">Investimento</th><th scope="col" className="py-3 font-medium">Participação</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {cities.map((city) => (
                  <tr key={city.name} className="transition-colors hover:-translate-y-px">
                    <th scope="row" className="py-3 text-left font-medium">{city.name}</th>
                    <td className="py-3 tabular-nums">{formatNumber(city.leads)}</td>
                    <td className="py-3 tabular-nums">{formatCents(city.spendCents)}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <span className="block h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                          <span className="block h-full rounded-full bg-primary" style={{ width: `${city.share * 100}%` }} />
                        </span>
                        <span className="text-xs tabular-nums text-muted-foreground">{Math.round(city.share * 100)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="atm-display text-2xl">Público</h2>
        {showAudience ? (
          <>
            <div className="grid gap-4 lg:grid-cols-2">
              <DistributionCard title="Gênero" items={gender} />
              <DistributionCard title="Idade" items={age} />
            </div>
            <DistributionCard title="Interesses" items={audience} />
            <p className="text-xs text-muted-foreground">
              Distribuições ilustrativas de {DEMO_LABEL.toLowerCase()}, usadas apenas para demonstrar a leitura de público. A segmentação real depende dos dados da conta de anúncios conectada.
            </p>
          </>
        ) : (
          <Card className="atm-surface">
            <CardContent className="flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">Gênero, idade e interesses</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Disponível a partir do plano Profissional. No plano Básico você vê apenas cidade e desempenho das campanhas.
                </p>
              </div>
              <Button asChild variant="outline" className="shrink-0">
                <Link href="/settings">Ver planos</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}

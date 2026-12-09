"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDown, ArrowUp } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DEMO_LABEL } from "@/lib/demo/dashboard";
import { cn } from "@/lib/utils";

/* Dados ilustrativos (mesmo formato da referência), em português. */

const anchors = [120, 119, 110, 100, 93, 75, 60, 56, 50, 55, 67, 85, 100, 115, 120];
function pointAt(i: number) {
  const t = (i / 95) * (anchors.length - 1);
  const a = Math.floor(t);
  const f = t - a;
  const all = Math.round(anchors[a] * (1 - f) + anchors[Math.min(a + 1, anchors.length - 1)] * f);
  const desktopShare = i < 24 ? 0.68 : i < 48 ? 0.55 : i < 72 ? 0.45 : 0.69;
  const desktop = Math.round(all * desktopShare);
  return { hour: i, allUsers: all, desktop, mobile: all - desktop };
}
const activeUsersData = Array.from({ length: 96 }, (_, i) => pointAt(i));
const xAxisTicks = [0, 32, 64, 95];
const xAxisLabels: Record<number, string> = {
  0: "1 abr 14:00",
  32: "1 abr 22:00",
  64: "2 abr 06:00",
  95: "2 abr 14:00",
};

const metrics = [
  { label: "Visitantes mensais", value: "27,3 mil", change: "+18,2%", positive: true, spark: [48, 46, 44, 42, 40, 18, 16, 38, 36, 34, 32, 30, 12, 10, 28, 26, 28, 32, 36, 14, 12, 40, 44, 48, 52, 56, 28, 24, 58, 62] },
  { label: "Visualizações de página", value: "48,2 mil", change: "+12,5%", positive: true, spark: [36, 38, 35, 37, 36, 14, 12, 38, 36, 34, 37, 35, 12, 10, 36, 34, 36, 35, 38, 14, 12, 40, 44, 50, 54, 56, 26, 22, 58, 60] },
  { label: "Duração média", value: "4,5 min", change: "-14,3%", positive: false, spark: [58, 56, 60, 58, 62, 30, 26, 60, 58, 62, 60, 58, 28, 24, 56, 54, 50, 46, 42, 18, 14, 38, 36, 34, 32, 30, 10, 8, 28, 26] },
  { label: "Taxa de rejeição", value: "42,3%", change: "-8,7%", positive: false, spark: [52, 56, 50, 54, 58, 62, 60, 54, 52, 56, 50, 54, 60, 58, 50, 48, 46, 44, 40, 46, 44, 38, 36, 34, 36, 32, 38, 36, 30, 28] },
];

const regionData = [
  { label: "América do Norte", value: 38, color: "var(--chart-1)" },
  { label: "EMEA", value: 28, color: "var(--chart-2)" },
  { label: "Ásia-Pacífico", value: 22, color: "var(--chart-3)" },
  { label: "América Latina", value: 8, color: "var(--primary)" },
  { label: "Outros", value: 4, color: "var(--muted-foreground)" },
];
const roleData = [
  { label: "Engenheiro", value: 45, color: "var(--chart-1)" },
  { label: "Gestor", value: 20, color: "var(--chart-2)" },
  { label: "Designer", value: 15, color: "var(--chart-3)" },
  { label: "Cientista de dados", value: 12, color: "var(--primary)" },
  { label: "Outros", value: 8, color: "var(--muted-foreground)" },
];

const topPages = [
  { page: "/home", views: 8420, newUsers: "62,3%", avgTime: "3:42" },
  { page: "/produtos", views: 6150, newUsers: "45,1%", avgTime: "4:15" },
  { page: "/planos", views: 4830, newUsers: "38,7%", avgTime: "2:58" },
  { page: "/blog", views: 3920, newUsers: "71,4%", avgTime: "5:30" },
  { page: "/docs", views: 3410, newUsers: "29,8%", avgTime: "6:12" },
  { page: "/sobre", views: 2980, newUsers: "55,6%", avgTime: "2:15" },
  { page: "/contato", views: 2540, newUsers: "48,2%", avgTime: "1:48" },
  { page: "/novidades", views: 2210, newUsers: "22,1%", avgTime: "4:55" },
  { page: "/suporte", views: 1870, newUsers: "59,3%", avgTime: "3:22" },
  { page: "/carreiras", views: 1520, newUsers: "83,1%", avgTime: "2:34" },
];
const maxViews = Math.max(...topPages.map((item) => item.views));

const topEvents = [
  { event: "page_view", count: 18420, users: 12300, newUsers: 4920 },
  { event: "session_start", count: 14850, users: 9870, newUsers: 3950 },
  { event: "first_visit", count: 8230, users: 8230, newUsers: 8230 },
  { event: "user_engagement", count: 6120, users: 4510, newUsers: 1580 },
  { event: "click", count: 3540, users: 2680, newUsers: 940 },
  { event: "scroll", count: 2910, users: 2140, newUsers: 750 },
  { event: "form_submit", count: 1870, users: 1350, newUsers: 540 },
  { event: "video_play", count: 1240, users: 980, newUsers: 390 },
  { event: "search", count: 960, users: 720, newUsers: 290 },
  { event: "share", count: 580, users: 410, newUsers: 160 },
];
const maxCount = Math.max(...topEvents.map((item) => item.count));

function Sparkline({ data }: { data: number[] }) {
  return (
    <div className="h-10 w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data.map((v, i) => ({ i, v }))}>
          <Line type="linear" dataKey="v" stroke="var(--chart-1)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function MetricCard({ label, value, change, positive, spark }: (typeof metrics)[number]) {
  return (
    <Card className="atm-surface atm-lift">
      <CardContent className="flex flex-col gap-3 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-3xl font-semibold tracking-tight tabular-nums">{value}</span>
          <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", positive ? "bg-success-soft text-success" : "bg-destructive/10 text-destructive")}>
            {positive ? <ArrowUp aria-hidden className="size-3" /> : <ArrowDown aria-hidden className="size-3" />}
            {change}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">Últimos 30 dias vs. período anterior</p>
        <Sparkline data={spark} />
      </CardContent>
    </Card>
  );
}

function StackedBarCard({ title, data }: { title: string; data: typeof regionData }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const chartData = [Object.fromEntries(data.map((item) => [item.label, item.value]))];
  return (
    <Card className="atm-surface">
      <CardHeader className="pb-2"><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="h-6 w-full overflow-hidden rounded-md">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 0, bottom: 0, left: 0 }} barCategoryGap={0}>
              <XAxis type="number" hide />
              <YAxis type="category" hide />
              {data.map((item, index) => (
                <Bar key={item.label} dataKey={item.label} stackId="stack" fill={item.color} isAnimationActive={false} radius={index === 0 ? [4, 0, 0, 4] : index === data.length - 1 ? [0, 4, 4, 0] : [0, 0, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {data.map((item) => (
            <li key={item.label} className="flex flex-wrap items-center gap-2 text-xs">
              <span aria-hidden className="size-2.5 rounded-sm" style={{ background: item.color }} />
              <span className="font-medium">{item.label}</span>
              <span className="text-muted-foreground">{item.value}% · {((item.value / total) * 100).toFixed(0)}%</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function Progress({ value, max }: { value: number; max: number }) {
  return (
    <span className="block h-1.5 w-full min-w-16 overflow-hidden rounded-full bg-muted">
      <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(4, (value / max) * 100)}%` }} />
    </span>
  );
}

export default function AnalyticsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Analytics"
        description={`Visão ilustrativa de audiência, engajamento e eventos · ${DEMO_LABEL.toLowerCase()}.`}
        breadcrumb={[{ label: "Painel" }, { label: "Analytics" }]}
        badge={<Badge variant="warning">{DEMO_LABEL}</Badge>}
      />

      <Card className="atm-surface">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Usuários ativos</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">96 intervalos de 15 minutos · 1 a 2 de abril</p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-72 w-full" role="img" aria-label="Gráfico de usuários ativos por dispositivo">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={activeUsersData} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
                <XAxis dataKey="hour" type="number" domain={[0, 95]} ticks={xAxisTicks} tickFormatter={(v: number) => xAxisLabels[v] ?? ""} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 120]} ticks={[0, 20, 40, 60, 80, 100, 120]} width={40} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ stroke: "var(--border-strong)", strokeDasharray: "3 3" }}
                  contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: "0.75rem", color: "var(--foreground)", fontSize: 12 }}
                />
                <Line type="linear" dataKey="allUsers" name="Todos" stroke="var(--chart-1)" strokeWidth={2} dot={false} />
                <Line type="linear" dataKey="desktop" name="Desktop" stroke="var(--chart-2)" strokeWidth={2} dot={false} />
                <Line type="linear" dataKey="mobile" name="Mobile" stroke="var(--chart-3)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-chart-1" /> Todos</span>
            <span className="inline-flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-chart-2" /> Desktop</span>
            <span className="inline-flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-chart-3" /> Mobile</span>
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, index) => <MetricCard key={metric.label} {...metric} spark={metrics[index].spark} />)}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="atm-display text-2xl">Demografia</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <StackedBarCard title="Região" data={regionData} />
          <StackedBarCard title="Cargo" data={roleData} />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="atm-display text-2xl">Engajamento</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="atm-surface">
            <CardHeader><CardTitle>Páginas mais visitadas</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr><th className="py-2 font-medium">Página</th><th className="py-2 font-medium">Visualizações</th><th className="py-2 font-medium">Novos</th><th className="py-2 font-medium">Tempo</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {topPages.map((item) => (
                    <tr key={item.page} className="transition-colors hover:bg-accent/30">
                      <th scope="row" className="py-2 text-left font-medium">{item.page}</th>
                      <td className="py-2"><div className="flex flex-col gap-1"><Progress value={item.views} max={maxViews} /><span className="text-xs tabular-nums text-muted-foreground">{item.views.toLocaleString("pt-BR")}</span></div></td>
                      <td className="py-2 tabular-nums">{item.newUsers}</td>
                      <td className="py-2 tabular-nums">{item.avgTime}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card className="atm-surface">
            <CardHeader><CardTitle>Eventos mais comuns</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr><th className="py-2 font-medium">Evento</th><th className="py-2 font-medium">Contagem</th><th className="py-2 font-medium">Usuários</th><th className="py-2 font-medium">Novos</th></tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {topEvents.map((item) => (
                    <tr key={item.event} className="transition-colors hover:bg-accent/30">
                      <th scope="row" className="py-2 text-left font-medium">{item.event}</th>
                      <td className="py-2"><div className="flex flex-col gap-1"><Progress value={item.count} max={maxCount} /><span className="text-xs tabular-nums text-muted-foreground">{item.count.toLocaleString("pt-BR")}</span></div></td>
                      <td className="py-2 tabular-nums">{item.users.toLocaleString("pt-BR")}</td>
                      <td className="py-2 tabular-nums">{item.newUsers.toLocaleString("pt-BR")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}

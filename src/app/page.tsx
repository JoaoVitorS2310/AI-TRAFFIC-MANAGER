import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  FileText,
  LockKeyhole,
  PlugZap,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { getDemoDashboardData, DEMO_LABEL } from "@/lib/demo/dashboard";
import { formatCents, formatNumber, formatPercent } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { PLANS } from "@/lib/plans/catalog";
import { Card } from "@/components/ui/card";
import { PageTransition } from "@/components/ui/page-transition";

const steps = [
  {
    icon: PlugZap,
    title: "Conecte sua conta",
    description: "Autorize o acesso à sua conta do Meta Ads pelo OAuth oficial. Tokens cifrados no servidor.",
  },
  {
    icon: Bot,
    title: "A IA analisa",
    description: "Diagnósticos explicáveis a partir das métricas reais: CPL, CTR, criativos e localização.",
  },
  {
    icon: ShieldCheck,
    title: "Você decide",
    description: "Nenhuma alteração é executada sem sua aprovação. Cada ação fica registrada no histórico.",
  },
];

const benefits = [
  { icon: TrendingUp, title: "Painel único", text: "Investimento, leads, CPL e evolução em um só lugar." },
  { icon: Bot, title: "IA que explica", text: "Evidência → diagnóstico → recomendação, em linguagem simples." },
  { icon: FileText, title: "Relatórios prontos", text: "Resumos semanais e mensais com exportação em PDF." },
  { icon: LockKeyhole, title: "Dados separados", text: "Cada organização enxerga apenas seus próprios dados." },
];

function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100;
      const y = 30 - ((value - min) / (max - min || 1)) * 24;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-8 w-full" aria-hidden>
      <polyline points={points} fill="none" stroke="var(--primary)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function HomePage() {
  const data = getDemoDashboardData();
  const spark = data.timeseries.slice(-14).map((day) => day.leads);

  return (
    <PageTransition>
      <main className="atm-fade-in relative min-h-screen overflow-hidden bg-background">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(70%_90%_at_50%_0%,var(--primary-soft),transparent_70%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[620px] opacity-[0.18] [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <header className="flex h-20 items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight" aria-label="AI Traffic Manager — início">
              <span className="flex size-9 items-center justify-center rounded-sm bg-primary text-primary-foreground">
                <BarChart3 aria-hidden className="size-5" />
              </span>
              AI Traffic Manager
            </Link>
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                transitionTypes={["nav-forward"]}
                className="rounded-sm px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Entrar
              </Link>
              <Link
                href="/cadastro"
                transitionTypes={["nav-forward"]}
                className="rounded-sm bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90"
              >
                Começar
              </Link>
            </div>
          </header>

          <section className="grid items-center gap-10 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-20">
            <div className="atm-stagger">
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Seu tráfego pago, <span className="text-primary">explicado</span> e otimizado.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Acompanhe investimento, leads e custo por lead em um painel claro. Receba diagnósticos
                da IA com a evidência por trás de cada recomendação — e aprove antes de qualquer mudança.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/cadastro"
                  transitionTypes={["nav-forward"]}
                  className="inline-flex h-11 items-center gap-2 rounded-sm bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary/90 hover:shadow-lg"
                >
                  Criar minha conta <ArrowRight aria-hidden className="size-4" />
                </Link>
                <Link
                  href="/login"
                  transitionTypes={["nav-forward"]}
                  className="inline-flex h-11 items-center gap-2 rounded-sm border border-border-strong bg-card px-6 text-sm font-semibold shadow-sm transition-colors hover:bg-accent"
                >
                  Já tenho conta
                </Link>
              </div>
              <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 aria-hidden className="size-4 text-success" />
                Sem preços publicados: condições comerciais são definidas pelo proprietário.
              </p>
            </div>

            <Card className="relative overflow-hidden border-border-strong shadow-lg">
              <div className="flex items-center gap-2 border-b border-border bg-muted/60 px-4 py-3">
                <span className="size-2.5 rounded-full bg-destructive/60" />
                <span className="size-2.5 rounded-full bg-warning/60" />
                <span className="size-2.5 rounded-full bg-success/60" />
                <span className="ml-3 text-xs font-medium text-muted-foreground">Visão geral · {DEMO_LABEL}</span>
              </div>
              <div className="grid grid-cols-3 gap-3 p-4 sm:p-5">
                {[
                  { label: "Investimento", value: formatCents(data.current.spendCents) },
                  { label: "Leads", value: formatNumber(data.current.leads) },
                  { label: "CPL", value: formatCents(data.current.cplCents) },
                ].map((item) => (
                  <div key={item.label} className="rounded-sm border border-border bg-background/60 p-3">
                    <p className="text-[11px] text-muted-foreground">{item.label}</p>
                    <p className="mt-1 truncate text-sm font-semibold tabular-nums sm:text-base">{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="px-4 pb-2 sm:px-5">
                <div className="flex items-end justify-between">
                  <p className="text-xs font-medium text-muted-foreground">Leads por dia</p>
                  <Badge variant="success">{formatPercent(data.variation.leadsPct / 100)}</Badge>
                </div>
                <Sparkline values={spark} />
              </div>
              <div className="space-y-2 p-4 pt-2 sm:p-5">
                {data.campaigns.map((campaign) => (
                  <div key={campaign.id} className="flex items-center justify-between gap-3 rounded-sm border border-border bg-background/60 px-3 py-2 text-xs">
                    <span className="truncate font-medium">{campaign.name}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{formatCents(campaign.cplCents)} / lead</span>
                  </div>
                ))}
              </div>
              <p className="border-t border-border bg-warning-soft px-4 py-2 text-[11px] text-warning">
        DEMONSTRAÇÃO: valores fictícios, não lidos da Meta Ads.
              </p>
            </Card>
          </section>

          <section aria-labelledby="como-funciona" className="border-t border-border py-16">
            <h2 id="como-funciona" className="text-2xl font-semibold tracking-tight sm:text-3xl">Como funciona</h2>
            <p className="mt-2 text-sm text-muted-foreground">Três passos, com você no controle.</p>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => (
                <Card key={step.title} className="atm-stagger p-6" style={{ "--stagger-index": index } as React.CSSProperties}>
                  <span className="flex size-10 items-center justify-center rounded-sm bg-primary-soft text-primary">
                    <step.icon aria-hidden className="size-5" />
                  </span>
                  <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-muted-foreground">0{index + 1}</p>
                  <h3 className="mt-1 text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                </Card>
              ))}
            </div>
          </section>

          <section aria-labelledby="beneficios" className="py-8">
            <h2 id="beneficios" className="sr-only">Benefícios</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {benefits.map((benefit) => (
                <div key={benefit.title} className="rounded-lg border border-border bg-card p-5 shadow-sm">
                  <benefit.icon aria-hidden className="size-5 text-primary" />
                  <h3 className="mt-4 font-semibold">{benefit.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{benefit.text}</p>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="planos" className="border-t border-border py-16">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="planos" className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  Um plano para cada operação
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  A diferença entre os planos é de capacidade operacional: contas de anúncios,
                  usuários, propostas por mês e limite de alteração de orçamento.
                </p>
              </div>
              <Badge variant="outline" className="w-fit">Preço a definir pelo proprietário</Badge>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {PLANS.map((plan) => {
                const featured = plan.code === "PRO";
                return (
                  <div
                    key={plan.code}
                    className={`relative flex flex-col rounded-lg border p-6 ${
                      featured ? "border-primary bg-primary-soft shadow-md" : "border-border bg-card"
                    }`}
                  >
                    {featured && (
                      <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                        Recomendado
                      </span>
                    )}
                    <h3 className="text-lg font-semibold">{plan.name}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{plan.description}</p>
                    <p className="mt-6 text-sm font-semibold">{plan.priceLabel}</p>
                    <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                      <li>{plan.limits.maxAdAccounts} conta(s) de anúncios</li>
                      <li>{plan.limits.maxUsers} usuário(s) na equipe</li>
                      <li>{plan.limits.maxProposalsPerMonth} propostas de otimização por mês</li>
                      <li>Ajuste de orçamento até {plan.limits.maxBudgetChangePct}% por alteração</li>
                    </ul>
                    <div className="mt-auto pt-6 text-xs text-muted-foreground">
                      {plan.code === "BASIC"
                        ? "Para começar com uma operação enxuta."
                        : plan.code === "PRO"
                          ? "Para quem já opera várias contas e precisa de histórico."
                          : "Para agências com equipe e volume alto de contas."}
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-6 text-xs text-muted-foreground">
              Não publicamos preços, descontos, garantias ou claim de “plano mais vendido”: não
              existem dados comerciais reais definidos. O plano Profissional é apenas o mais
              recomendado pelos limites que oferece.
            </p>
          </section>

          <section className="my-16 rounded-xl border border-warning/30 bg-warning-soft p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold">Transparência antes de tudo</h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  Os números exibidos nesta página são de DEMONSTRAÇÃO. A integração com a Meta Ads
                  depende das credenciais do proprietário; a IA usa um modelo real apenas se uma chave
                  de API for configurada. Nada aqui finge estar conectado à sua conta.
                </p>
              </div>
              <Badge variant="warning" className="w-fit shrink-0">Dados demo</Badge>
            </div>
          </section>

          <section className="flex flex-col items-start justify-between gap-6 border-t border-border py-14 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Pronto para organizar sua operação?</h2>
              <p className="mt-2 text-sm text-muted-foreground">Comece com uma conta e crie sua primeira organização.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/cadastro" transitionTypes={["nav-forward"]} className="inline-flex h-11 items-center gap-2 rounded-sm bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90">
                Criar conta <ArrowRight aria-hidden className="size-4" />
              </Link>
              <Link href="/login" transitionTypes={["nav-forward"]} className="inline-flex h-11 items-center rounded-sm border border-border-strong bg-card px-6 text-sm font-semibold hover:bg-accent">
                Entrar
              </Link>
            </div>
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-8 text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} AI Traffic Manager</span>
            <span>Interface em português brasileiro · dados de demonstração identificados</span>
          </footer>
        </div>
      </main>
    </PageTransition>
  );
}

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  LockKeyhole,
  MessageSquareText,
  ScanSearch,
  ShieldCheck,
} from "lucide-react";
import { getDemoDashboardData, DEMO_LABEL } from "@/lib/demo/dashboard";
import { formatCents, formatNumber, formatPercent } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { PLANS } from "@/lib/plans/catalog";
import { PageTransition } from "@/components/ui/page-transition";

const steps = [
  {
    title: "Conecte",
    description: "Autorize sua conta do Meta Ads pelo OAuth oficial. Tokens cifrados no servidor.",
  },
  {
    title: "Entenda",
    description: "A IA cruza investimento, leads, criativos e localização — e mostra a evidência.",
  },
  {
    title: "Decida",
    description: "Aprovar, rejeitar ou ajustar: nenhuma alteração acontece sem sua confirmação.",
  },
];

const routine = [
  {
    label: "Leitura do dia",
    text: "Investimento, leads, CPL e variação em um só lugar, com evolução e distribuição geográfica.",
  },
  {
    label: "Diagnóstico",
    text: "Cada alerta traz os números que o geraram. Você vê o porquê antes de qualquer recomendação.",
  },
  {
    label: "Conversa",
    text: "Pergunte sobre um insight específico. A IA responde com o contexto daquela análise.",
  },
  {
    label: "Entrega",
    text: "Relatórios semanais e mensais com snapshot congelado e exportação em PDF.",
  },
];

function LandingSparkline({ values }: { values: number[] }) {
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
      <polyline
        className="landing-line"
        points={points}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export default function HomePage() {
  const data = getDemoDashboardData();
  const spark = data.timeseries.slice(-14).map((day) => day.leads);
  const byCpl = [...data.ads].sort((a, b) => a.cplCents - b.cplCents);
  const best = byCpl[0];
  const worst = byCpl[byCpl.length - 1];
  const ratio = worst && best ? worst.cplCents / best.cplCents : 0;

  return (
    <PageTransition>
      <main className="relative min-h-screen overflow-hidden bg-background">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[720px] bg-[radial-gradient(65%_85%_at_50%_0%,var(--primary-soft),transparent_72%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[720px] opacity-[0.15] [background-image:linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [background-size:52px_52px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <header className="flex h-20 items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight" aria-label="AI Traffic Manager — início">
              <span className="flex size-9 items-center justify-center rounded-sm bg-primary text-primary-foreground">
                <BarChart3 aria-hidden className="size-5" />
              </span>
              AI Traffic Manager
            </Link>
            <nav className="flex items-center gap-2 text-sm" aria-label="Navegação principal">
              <a href="#como-funciona" className="hidden rounded-sm px-3 py-2 text-muted-foreground transition-colors hover:text-foreground sm:inline-block">
                Como funciona
              </a>
              <a href="#planos" className="hidden rounded-sm px-3 py-2 text-muted-foreground transition-colors hover:text-foreground sm:inline-block">
                Planos
              </a>
              <Link href="/login" transitionTypes={["nav-forward"]} className="rounded-sm px-4 py-2 font-medium text-muted-foreground transition-colors hover:text-foreground">
                Entrar
              </Link>
              <Link href="/cadastro" transitionTypes={["nav-forward"]} className="rounded-sm bg-primary px-4 py-2 font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow-md">
                Começar
              </Link>
            </nav>
          </header>

          <section className="grid items-center gap-12 py-16 lg:grid-cols-[1.02fr_1fr] lg:py-24">
            <div>
              <h1 className="landing-headline max-w-2xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Pare de adivinhar. <span className="text-primary">Entenda</span> cada real investido.
              </h1>
              <p className="landing-copy mt-7 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Um painel que mostra investimento, leads e custo por lead. Uma IA que explica com
                evidência o que encontrou — e só muda sua campanha depois que você aprovar.
              </p>
              <div className="landing-actions mt-9 flex flex-wrap gap-3">
                <Link
                  href="/cadastro"
                  transitionTypes={["nav-forward"]}
                  className="inline-flex h-12 items-center gap-2 rounded-sm bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-lg"
                >
                  Criar minha conta <ArrowRight aria-hidden className="size-4" />
                </Link>
                <Link
                  href="#como-funciona"
                  className="inline-flex h-12 items-center rounded-sm border border-border-strong bg-card px-6 text-sm font-semibold shadow-sm transition-colors hover:bg-accent"
                >
                  Ver como funciona
                </Link>
              </div>
              <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
                <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
                Sem preços publicados: condições comerciais são definidas pelo proprietário.
              </p>
            </div>

            <div className="landing-panel relative mb-32 sm:mb-36">
              <div className="overflow-hidden rounded-lg border border-border-strong bg-card shadow-lg">
                <div className="landing-panel-bar flex items-center gap-2 border-b border-border bg-muted/60 px-4 py-3">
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
                  ].map((item, index) => (
                    <div
                      key={item.label}
                      className="landing-panel-kpi rounded-sm border border-border bg-background/60 p-3"
                      style={{ "--panel-index": index } as React.CSSProperties}
                    >
                      <p className="text-[11px] text-muted-foreground">{item.label}</p>
                      <p className="mt-1 truncate text-sm font-semibold tabular-nums sm:text-base">{item.value}</p>
                    </div>
                  ))}
                </div>

                <div className="landing-panel-chart px-4 pb-2 sm:px-5">
                  <div className="flex items-end justify-between">
                    <p className="text-xs font-medium text-muted-foreground">Leads por dia</p>
                    <Badge variant="success">{formatPercent(data.variation.leadsPct / 100)}</Badge>
                  </div>
                  <LandingSparkline values={spark} />
                </div>

                <div className="space-y-2 p-4 pt-2 sm:p-5">
                  {data.campaigns.map((campaign, index) => (
                    <div
                      key={campaign.id}
                      className="landing-panel-row flex items-center justify-between gap-3 rounded-sm border border-border bg-background/60 px-3 py-2 text-xs"
                      style={{ "--panel-index": index } as React.CSSProperties}
                    >
                      <span className="truncate font-medium">{campaign.name}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">{formatCents(campaign.cplCents)} / lead</span>
                    </div>
                  ))}
                </div>
                <p className="border-t border-border bg-warning-soft px-4 py-2 text-[11px] text-warning">
                  DEMONSTRAÇÃO: valores fictícios, não lidos da Meta Ads.
                </p>
              </div>

              <div className="landing-diagnostic absolute -bottom-28 left-4 right-4 rounded-lg border border-primary/30 bg-popover p-4 shadow-lg sm:-bottom-32 sm:left-auto sm:right-6 sm:w-80">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                  <ScanSearch aria-hidden className="size-4" /> Diagnóstico da IA
                </div>
                <p className="mt-2 text-sm font-medium">
                  {worst?.name} teve CPL {ratio.toFixed(2).replace(".", ",")}x maior que {best?.name}.
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Evidência: {formatCents(worst?.cplCents ?? 0)} contra {formatCents(best?.cplCents ?? 0)}.
                  Recomendação sujeita à sua aprovação.
                </p>
              </div>
            </div>
          </section>

          <section className="border-t border-border py-20 pt-28">
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
              <h2 className="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
                O problema não é falta de dados. É falta de clareza.
              </h2>
              <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
                <p>
                  Você vê leads chegando, mas não sabe quais campanhas realmente trazem pessoas que
                  respondem. O relatório chega tarde. O criativo cansa sem aviso. E toda decisão
                  depende de abrir cinco telas e cruzar planilhas.
                </p>
                <p>
                  O AI Traffic Manager junta essas peças, explica o que os números dizem e deixa a
                  decisão final com você. Sem promessa de resultado — com rastreabilidade de cada
                  recomendação.
                </p>
              </div>
            </div>
          </section>

          <section id="como-funciona" className="scroll-mt-24 border-t border-border py-20">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Como funciona</h2>
            <p className="mt-2 text-sm text-muted-foreground">Três movimentos, com você no controle.</p>
            <div className="relative mt-10 grid gap-10 md:grid-cols-3">
              <span aria-hidden className="landing-step-line absolute left-0 right-0 top-4 h-px bg-border" />
              {steps.map((step, index) => (
                <div key={step.title} className="relative">
                  <span className="relative z-10 flex size-8 items-center justify-center rounded-full border border-primary bg-background text-xs font-semibold text-primary">
                    {index + 1}
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="border-t border-border py-20">
            <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  A IA mostra o caminho até a decisão
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Não é uma resposta pronta. É uma cadeia que você consegue auditar.
                </p>
              </div>
              <ol className="space-y-4">
                {[
                  { label: "Evidência", text: `${formatCents(best?.cplCents ?? 0)} de CPL no melhor anúncio contra ${formatCents(worst?.cplCents ?? 0)} no pior.`, icon: ScanSearch },
                  { label: "Diagnóstico", text: "Diferença de criativo, não necessariamente de público.", icon: BarChart3 },
                  { label: "Recomendação", text: "Testar variações do formato vencedor antes de mexer no orçamento.", icon: MessageSquareText },
                  { label: "Aprovação", text: "Você revisa, aprova ou rejeita. Cada escolha fica no histórico.", icon: ClipboardCheck },
                ].map((item, index) => (
                  <li key={item.label} className="flex gap-4 border-b border-border pb-4 last:border-0 last:pb-0">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-primary">
                      <item.icon aria-hidden className="size-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{index + 1}. {item.label}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section aria-labelledby="rotina" className="border-t border-border py-20">
            <h2 id="rotina" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              O que muda na rotina
            </h2>
            <dl className="mt-8 divide-y divide-border border-y border-border">
              {routine.map((item) => (
                <div key={item.label} className="grid gap-2 py-5 sm:grid-cols-[200px_1fr] sm:gap-8">
                  <dt className="font-semibold">{item.label}</dt>
                  <dd className="text-sm leading-relaxed text-muted-foreground">{item.text}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="planos" className="scroll-mt-24 border-t border-border py-20">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="planos" className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  Um plano para cada operação
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  A diferença é de capacidade: contas de anúncios, pessoas na equipe, propostas por
                  mês e limite de alteração de orçamento. Profissional é o mais recomendado pelos
                  limites; não afirmamos qual é o mais vendido.
                </p>
              </div>
              <Badge variant="outline" className="w-fit">Preço a definir pelo proprietário</Badge>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {PLANS.map((plan) => {
                const featured = plan.code === "PRO";
                return (
                  <div
                    key={plan.code}
                    className={`group relative flex flex-col rounded-lg border p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                      featured ? "border-primary bg-primary-soft" : "border-border bg-card"
                    }`}
                  >
                    {featured && (
                      <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                        Mais recomendado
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
                          ? "Para quem já opera várias contas e quer histórico."
                          : "Para agências com equipe e volume alto de contas."}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="my-16 grid gap-6 rounded-xl border border-warning/30 bg-warning-soft p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <h2 className="text-lg font-semibold">Transparência antes de tudo</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                Os números desta página são de DEMONSTRAÇÃO. A integração com a Meta depende das
                credenciais do proprietário; o modelo de linguagem só é usado se uma chave de API
                for configurada. Nada aqui finge estar conectado à sua conta.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="warning">{DEMO_LABEL}</Badge>
              <Badge variant="outline"><LockKeyhole aria-hidden className="size-3" /> Dados isolados</Badge>
              <Badge variant="outline"><ShieldCheck aria-hidden className="size-3" /> Aprovação humana</Badge>
            </div>
          </section>

          <section className="flex flex-col items-start justify-between gap-6 border-t border-border py-16 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Pronto para organizar sua operação?</h2>
              <p className="mt-2 text-sm text-muted-foreground">Comece com uma conta e crie sua primeira organização.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/cadastro" transitionTypes={["nav-forward"]} className="inline-flex h-12 items-center gap-2 rounded-sm bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg">
                Criar conta <ArrowRight aria-hidden className="size-4" />
              </Link>
              <Link href="/login" transitionTypes={["nav-forward"]} className="inline-flex h-12 items-center rounded-sm border border-border-strong bg-card px-6 text-sm font-semibold transition-colors hover:bg-accent">
                Entrar
              </Link>
            </div>
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-8 text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} AI Traffic Manager</span>
            <span>Interface em português brasileiro · dados de demonstração identificados</span>
            <span className="flex items-center gap-1.5"><FileText aria-hidden className="size-3" /> Relatórios com PDF</span>
          </footer>
        </div>
      </main>
    </PageTransition>
  );
}

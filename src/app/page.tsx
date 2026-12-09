import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FileText,
  GitBranch,
  Lightbulb,
  LockKeyhole,
  ScanSearch,
  ShieldCheck,
} from "lucide-react";
import { getDemoDashboardData, DEMO_LABEL } from "@/lib/demo/dashboard";
import { formatCents, formatNumber, formatPercent } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PLANS, PREMIUM_FEATURES } from "@/lib/plans/catalog";
import { PageTransition } from "@/components/ui/page-transition";
import { CtaGlow } from "@/components/landing/cta-glow";

const steps = [
  {
    title: "Conecte",
    text: "Autorize sua conta do Meta Ads pelo OAuth oficial. Os tokens ficam cifrados no servidor.",
  },
  {
    title: "Entenda",
    text: "A IA cruza investimento, leads, criativos e localização e mostra a evidência de cada achado.",
  },
  {
    title: "Decida",
    text: "Aprovar, rejeitar ou ajustar. Nenhuma alteração acontece sem a sua confirmação.",
  },
];

const friction = [
  {
    title: "Você vê leads, não vê qualidade",
    text: "O volume chega antes de qualquer sinal sobre quem responde. Sem isso, otimizar é chutar mais alto.",
  },
  {
    title: "O relatório chega tarde",
    text: "Quando o resumo fica pronto, o criativo já cansou e o orçamento já foi gasto.",
  },
  {
    title: "Toda decisão mora em cinco telas",
    text: "Painel da Meta, planilha, WhatsApp do cliente, doc de criativo e um histórico que ninguém encontra.",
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

const faqs = [
  {
    q: "O painel já está conectado à minha conta da Meta?",
    a: "Não por padrão. A integração usa OAuth oficial e só funciona depois que as credenciais do aplicativo Meta são configuradas e você autoriza o acesso. Enquanto isso, as telas usam dados de demonstração claramente rotulados.",
  },
  {
    q: "A IA muda minhas campanhas sozinha?",
    a: "Não. Ela diagnostica e propõe alterações. Cada proposta precisa ser aprovada por um usuário autorizado, e a execução automática vem desabilitada por configuração até liberação explícita.",
  },
  {
    q: "Os números que aparecem no site são reais?",
    a: `São de ${DEMO_LABEL.toLowerCase()} enquanto não houver uma conta da Meta conectada. O painel de exemplo usa um gerador local de métricas fictícias. Nenhum número é inventado para parecer resultado real.`,
  },
  {
    q: "Preciso de chave de IA para usar?",
    a: "O provedor padrão é o Gemini, com nível gratuito sujeito a cotas. Sem chave de modelo, a plataforma continua funcionando em modo determinístico, com regras explícitas sobre as métricas.",
  },
  {
    q: "Meus dados ficam separados dos de outros clientes?",
    a: "Sim. Cada organização tem seus próprios dados, membros e permissões. O acesso é verificado no banco a cada requisição, com papéis owner, admin, member e viewer.",
  },
  {
    q: "Quanto custa?",
    a: "Os planos são assinaturas mensais de R$ 49,99 (Básico), R$ 79,99 (Profissional) e R$ 139,99 (Premium), cobradas pelo Stripe em BRL. O Premium inclui execução de otimizações aprovadas, relatórios sem cota mensal e histórico de conversas ilimitado.",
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

function Ticker({ items }: { items: string[] }) {
  return (
    <div
      className="atm-marquee relative overflow-hidden border-y border-border bg-muted/40 py-3"
      aria-label={`Métricas de demonstração: ${items.slice(0, 4).join(", ")}`}
    >
      <div className="atm-marquee-track flex w-max items-center text-xs text-muted-foreground">
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
            {items.map((item, index) => (
              <li key={`${copy}-${index}`} className="flex items-center gap-3 px-6">
                <span aria-hidden className="size-1 rounded-full bg-primary/60" />
                <span className="whitespace-nowrap tabular-nums">{item}</span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  const data = getDemoDashboardData();
  const spark = data.timeseries.slice(-14).map((day) => day.leads);
  const byCpl = [...data.ads].sort((a, b) => a.cplCents - b.cplCents);
  const best = byCpl[0];
  const worst = byCpl[byCpl.length - 1];
  const ratio = worst && best ? worst.cplCents / best.cplCents : 0;
  const featuredPlan = PLANS.find((plan) => plan.code === "PRO") ?? PLANS[1];

  const ticker = [
    `Investimento ${formatCents(data.current.spendCents)}`,
    `Leads ${formatNumber(data.current.leads)}`,
    `CPL ${formatCents(data.current.cplCents)}`,
    data.campaigns[0] ? `${data.campaigns[0].name} · ${formatCents(data.campaigns[0].cplCents)}/lead` : "",
    data.campaigns[1] ? `${data.campaigns[1].name} · ${formatCents(data.campaigns[1].cplCents)}/lead` : "",
    data.campaigns[2] ? `${data.campaigns[2].name} · ${formatCents(data.campaigns[2].cplCents)}/lead` : "",
    `${DEMO_LABEL} · valores fictícios`,
  ].filter(Boolean);

  const planRows = [
    { label: "Contas de anúncios", get: (plan: (typeof PLANS)[number]) => String(plan.limits.maxAdAccounts) },
    { label: "Usuários na equipe", get: (plan: (typeof PLANS)[number]) => String(plan.limits.maxUsers) },
    { label: "Propostas de otimização por mês", get: (plan: (typeof PLANS)[number]) => String(plan.limits.maxProposalsPerMonth) },
    { label: "Relatórios por mês", get: (plan: (typeof PLANS)[number]) => plan.limits.maxReportsPerMonth === null ? "Ilimitados" : String(plan.limits.maxReportsPerMonth) },
    { label: "Histórico de conversas", get: (plan: (typeof PLANS)[number]) => plan.limits.chatHistoryRetentionDays === null ? "Ilimitado" : `${plan.limits.chatHistoryRetentionDays} dias` },
    { label: "Execução de otimizações aprovadas", get: (plan: (typeof PLANS)[number]) => plan.limits.allowAutoExecution ? "Sim" : "Não" },
    { label: "Ajuste de orçamento por alteração", get: (plan: (typeof PLANS)[number]) => `${plan.limits.maxBudgetChangePct}%` },
  ];

  return (
    <PageTransition>
      <div className="relative min-h-screen overflow-x-clip bg-background">
        <div aria-hidden className="atm-scroll-progress fixed inset-x-0 top-0 z-40 h-0.5 bg-primary" />

        <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight" aria-label="AI Traffic Manager — início">
              <span className="flex size-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
                <BarChart3 aria-hidden className="size-4" />
              </span>
              <span className="hidden sm:inline">AI Traffic Manager</span>
            </Link>
            <nav className="hidden items-center gap-1 text-sm md:flex" aria-label="Seções da página">
              <a href="#como-funciona" className="rounded-sm px-3 py-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">Como funciona</a>
              <a href="#inteligencia" className="rounded-sm px-3 py-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">Inteligência</a>
              <a href="#planos" className="rounded-sm px-3 py-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">Planos</a>
              <a href="#faq" className="rounded-sm px-3 py-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">FAQ</a>
            </nav>
            <div className="flex items-center gap-2">
              <Link href="/login" transitionTypes={["nav-forward"]} className="rounded-sm px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                Entrar
              </Link>
              <Link href="/cadastro" transitionTypes={["nav-forward"]} className="rounded-sm bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
                Começar
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <section className="relative isolate grid items-end gap-12 pb-16 pt-14 lg:grid-cols-[1.08fr_1fr] lg:gap-16 lg:pb-20 lg:pt-20">
            <div aria-hidden className="atm-grid-bg pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px]" />
            <div aria-hidden className="atm-glow pointer-events-none -z-10 left-[8%] top-10 h-80 w-[34rem]" />
            <div className="pb-2">
              <h1 className="landing-headline atm-display max-w-[15ch] text-5xl font-normal leading-[1.02] sm:text-6xl lg:text-7xl">
                <span className="atm-mask"><span className="atm-mask-word" style={{ "--word-index": 0 } as React.CSSProperties}>Pare de adivinhar.</span></span>{" "}
                <span className="relative inline-block">
                  <span className="atm-mask">
                    <span className="atm-mask-word text-primary" style={{ "--word-index": 1 } as React.CSSProperties}>Entenda</span>
                  </span>
                  <svg
                    aria-hidden
                    viewBox="0 0 200 10"
                    preserveAspectRatio="none"
                    className="absolute -bottom-1.5 left-0 h-2.5 w-full overflow-visible"
                  >
                    <path
                      className="atm-underline"
                      pathLength={100}
                      d="M2 7 C 40 2, 78 9, 118 5 S 178 2, 198 6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </span>{" "}
                <span className="atm-mask"><span className="atm-mask-word" style={{ "--word-index": 2 } as React.CSSProperties}>cada real investido.</span></span>
              </h1>

              <p className="landing-copy mt-8 max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
                Um painel que mostra o que aconteceu. Uma IA que explica por quê. E nenhuma
                alteração na sua campanha sem a sua aprovação.
              </p>

              <div className="landing-actions mt-9 flex flex-wrap items-center gap-3">
                <Link
                  href="/cadastro"
                  transitionTypes={["nav-forward"]}
                  className="inline-flex h-12 items-center gap-2 rounded-sm bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-lg"
                >
                  Criar minha conta <ArrowRight aria-hidden className="size-4" />
                </Link>
                <a
                  href="#como-funciona"
                  className="inline-flex h-12 items-center rounded-sm border border-border-strong bg-card px-6 text-sm font-semibold shadow-sm transition-colors hover:bg-accent"
                >
                  Ver como funciona
                </a>
              </div>

              <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
                <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
                Assinaturas mensais em BRL via Stripe · planos a partir de R$ 49,99.
              </p>
            </div>

            <div className="landing-panel relative mb-32 sm:mb-36">
              <div className="atm-bezel">
                <div className="atm-device-in overflow-hidden rounded-lg border border-border-strong bg-card shadow-lg">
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
              </div>

              <div className="landing-diagnostic atm-flow-card atm-float absolute -bottom-28 left-4 right-4 sm:-bottom-32 sm:left-auto sm:right-6 sm:w-80">
                <div className="flex items-center gap-2 text-xs font-semibold text-sky">
                  <ScanSearch aria-hidden className="size-4" /> Diagnóstico da IA
                  <span aria-hidden className="atm-live-dot ml-auto size-1.5 rounded-full bg-sky" />
                </div>
                <p className="mt-2 text-sm font-medium text-deep-ink">
                  {worst?.name} teve CPL {ratio.toFixed(2).replace(".", ",")}x maior que {best?.name}.
                </p>
                <p className="mt-1 text-xs text-deep-muted">
                  Evidência: {formatCents(worst?.cplCents ?? 0)} contra {formatCents(best?.cplCents ?? 0)}.
                  Recomendação sujeita à sua aprovação.
                </p>
              </div>
            </div>
          </section>

          <Ticker items={ticker} />

          <section id="problema" className="atm-reveal border-b border-border py-20 lg:py-24">
            <div className="mb-14 grid gap-8 border-y border-border py-7 sm:grid-cols-3">
              {[
                { label: "Investimento acompanhado", value: formatCents(data.current.spendCents) },
                { label: "Leads no período", value: formatNumber(data.current.leads) },
                { label: "CPL médio", value: formatCents(data.current.cplCents) },
              ].map((stat) => (
                <div key={stat.label} className="atm-count">
                  <p className="atm-kicker">{stat.label}</p>
                  <p className="mt-3 text-3xl font-semibold tracking-[-0.04em] tabular-nums sm:text-4xl">{stat.value}</p>
                </div>
              ))}
            </div>
            <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
              <div>
                <h2 className="max-w-md text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                  O problema não é falta de dados. É falta de clareza.
                </h2>
                <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  O AI Traffic Manager junta as peças, explica o que os números dizem e deixa a
                  decisão final com você. Sem promessa de resultado, com rastreabilidade de cada
                  recomendação.
                </p>
              </div>
              <dl className="divide-y divide-border border-y border-border">
                {friction.map((item, index) => (
                  <div key={item.title} className="group grid gap-2 py-6 sm:grid-cols-[auto_1fr] sm:gap-6">
                    <dt className="flex items-start gap-3 text-sm font-semibold">
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-border text-xs tabular-nums text-muted-foreground transition-colors group-hover:border-primary group-hover:text-primary">
                        {index + 1}
                      </span>
                      {item.title}
                    </dt>
                    <dd className="text-sm leading-relaxed text-muted-foreground sm:pl-1">{item.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section id="como-funciona" className="atm-reveal scroll-mt-24 border-b border-border py-20 lg:py-24">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Como funciona</h2>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                Três movimentos. Em todos eles, a decisão final é sua.
              </p>
            </div>
            <ol className="relative mt-14 grid gap-10 md:grid-cols-3">
              <span aria-hidden className="atm-path-line absolute left-0 right-0 top-4 hidden h-px bg-border md:block" />
              {steps.map((step, index) => (
                <li key={step.title} className="relative">
                  <span className="relative z-10 flex size-8 items-center justify-center rounded-full border border-primary bg-background text-xs font-semibold tabular-nums text-primary">
                    {index + 1}
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section id="inteligencia" className="atm-reveal scroll-mt-24 border-b border-border py-20 lg:py-24">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Uma recomendação que você consegue auditar
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Não é uma resposta pronta. É uma cadeia que você revisa antes de concordar.
              </p>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-4">
              {[
                {
                  icon: ScanSearch,
                  label: "Evidência",
                  text: `${formatCents(best?.cplCents ?? 0)} de CPL no melhor anúncio contra ${formatCents(worst?.cplCents ?? 0)} no pior.`,
                },
                {
                  icon: GitBranch,
                  label: "Diagnóstico",
                  text: `Diferença de ${ratio.toFixed(2).replace(".", ",")}x no custo por lead. O criativo é o primeiro suspeito, não necessariamente o público.`,
                },
                {
                  icon: Lightbulb,
                  label: "Recomendação",
                  text: "Testar variações do formato vencedor antes de mexer no orçamento.",
                },
                {
                  icon: ClipboardCheck,
                  label: "Aprovação",
                  text: "Você revisa, aprova ou rejeita. Cada escolha fica no histórico.",
                },
              ].map((item, index, list) => (
                <div key={item.label} className="atm-surface atm-lift group relative rounded-xl border border-border p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary">
                      <item.icon aria-hidden className="size-4" />
                    </span>
                    {item.label}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                  {index < list.length - 1 && (
                    <ArrowRight aria-hidden className="absolute -right-4 top-1/2 hidden size-4 -translate-y-1/2 text-border-strong md:block" />
                  )}
                </div>
              ))}
            </div>
          </section>

          <section id="rotina" className="atm-reveal border-b border-border py-20 lg:py-24">
            <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
              <h2 className="max-w-sm text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                O que muda na rotina
              </h2>
              <dl className="divide-y divide-border border-y border-border">
                {routine.map((item) => (
                  <div key={item.label} className="grid gap-2 py-5 transition-colors hover:bg-accent/30 sm:grid-cols-[200px_1fr] sm:gap-8 sm:px-2">
                    <dt className="font-semibold">{item.label}</dt>
                    <dd className="text-sm leading-relaxed text-muted-foreground">{item.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section id="planos" className="atm-reveal scroll-mt-24 border-b border-border py-20 lg:py-24">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Planos por capacidade</h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  A diferença é operacional: contas, equipe, propostas e o limite de cada alteração
                  de orçamento. O Profissional é o mais recomendado pelos limites que oferece.
                </p>
              </div>
              <Badge variant="primary" className="w-fit">Cobrança mensal via Stripe</Badge>
            </div>

            <div className="atm-deep-panel relative mt-10 overflow-hidden rounded-xl p-6 sm:p-8">
              <div aria-hidden className="atm-glow -right-24 -top-28 h-80 w-80 opacity-40" />
              <div className="relative">
                <div className="flex flex-wrap items-end justify-between gap-6">
                  <div>
                    <p className="atm-kicker !text-deep-muted">Plano {featuredPlan.name}</p>
                    <p className="atm-count mt-3 text-5xl font-semibold tracking-[-0.05em] tabular-nums text-deep-ink">
                      {featuredPlan.priceLabel.replace("/mês", "")}
                      <span className="ml-1 text-lg font-normal text-deep-muted">/mês</span>
                    </p>
                    <p className="mt-3 max-w-lg text-sm text-deep-muted">{featuredPlan.description}</p>
                  </div>
                  <span className="rounded-full border border-deep-muted/30 px-3 py-1 text-xs text-deep-muted">
                    Cobrança mensal via Stripe
                  </span>
                </div>
                <ul className="mt-7 grid gap-2 sm:grid-cols-3">
                  {[
                    `${featuredPlan.limits.maxAdAccounts} conta(s) de anúncios`,
                    `${featuredPlan.limits.maxUsers} usuário(s) na equipe`,
                    `${featuredPlan.limits.maxProposalsPerMonth} propostas/mês`,
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2 text-sm text-deep-ink">
                      <CheckCircle2 aria-hidden className="size-4 shrink-0 text-sky" /> {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full min-w-[640px] text-sm">
                <caption className="sr-only">Comparação de limites entre os planos Básico, Profissional e Premium</caption>
                <thead className="border-b border-border text-left">
                  <tr>
                    <th scope="col" className="px-5 py-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">Recurso</th>
                    {PLANS.map((plan) => (
                      <th
                        key={plan.code}
                        scope="col"
                        className={`px-5 py-4 font-semibold ${plan.code === featuredPlan.code ? "bg-primary-soft text-primary" : ""}`}
                      >
                        <span className="flex flex-wrap items-center gap-2">
                          {plan.name}
                          {plan.code === featuredPlan.code && <Badge variant="primary">Recomendado</Badge>}
                        </span>
                        <span className="mt-1 block text-xs font-normal text-muted-foreground">{plan.priceLabel}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {planRows.map((row) => (
                    <tr key={row.label} className="transition-colors hover:bg-accent/30">
                      <th scope="row" className="px-5 py-4 text-left font-medium text-muted-foreground">{row.label}</th>
                      {PLANS.map((plan) => (
                        <td key={plan.code} className={`px-5 py-4 tabular-nums ${plan.code === featuredPlan.code ? "bg-primary-soft/50 font-medium" : ""}`}>
                          {row.get(plan)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-8 grid gap-4 rounded-lg border border-primary/25 bg-primary-soft p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">Exclusivo do Premium · R$ 139,99/mês</h3>
                <Badge variant="primary">Só no Premium</Badge>
              </div>
              <ul className="grid gap-3 sm:grid-cols-3">
                {PREMIUM_FEATURES.map((feature) => (
                  <li key={feature.key} className="rounded-md border border-primary/20 bg-card/70 p-4">
                    <p className="text-sm font-semibold">{feature.label}</p>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{feature.description}</p>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-5 max-w-3xl text-xs leading-relaxed text-muted-foreground">
              Valores em reais, por mês, cobrados pelo Stripe. Não anunciamos descontos, garantias ou
              alegação de “plano mais vendido”. A execução de otimizações continua exigindo aprovação
              humana e configuração explícita da integração com a Meta.
            </p>
          </section>

          <section className="atm-reveal border-b border-border py-10">
            <div className="flex flex-col gap-5 rounded-lg border border-warning/30 bg-warning-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="max-w-2xl">
                <h2 className="text-lg font-semibold">Transparência antes de tudo</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Os números desta página são de {DEMO_LABEL}. A integração com a Meta depende das
                  credenciais do proprietário; a IA usa um modelo real apenas se uma chave for
                  configurada. Nada aqui finge estar conectado à sua conta.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Badge variant="warning">{DEMO_LABEL}</Badge>
                <Badge variant="outline"><LockKeyhole aria-hidden className="size-3" /> Dados isolados</Badge>
                <Badge variant="outline"><ShieldCheck aria-hidden className="size-3" /> Aprovação humana</Badge>
              </div>
            </div>
          </section>

          <section id="faq" className="atm-reveal scroll-mt-24 border-b border-border py-20 lg:py-24">
            <div className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr]">
              <div>
                <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Perguntas diretas</h2>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  O que o produto faz, o que ainda depende de credenciais e o que não prometemos.
                </p>
              </div>
              <div className="divide-y divide-border border-y border-border">
                {faqs.map((faq) => (
                  <details key={faq.q} className="group py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                      {faq.q}
                      <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
                    </summary>
                    <p className="atm-state-in mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <section className="atm-reveal py-20">
            <div className="atm-deep-panel relative flex flex-col items-start justify-between gap-8 overflow-hidden rounded-xl p-8 sm:p-10 lg:flex-row lg:items-center">
              <CtaGlow />
              <div className="relative z-10">
                <h2 className="atm-display max-w-xl text-3xl text-deep-ink sm:text-4xl">
                  Pronto para enxergar o que os números escondem?
                </h2>
                <p className="mt-3 text-sm text-deep-muted">
                  Crie sua conta e configure a organização em poucos minutos.
                </p>
              </div>
              <div className="relative z-10 flex flex-wrap gap-3">
                <Button asChild size="lg" className="bg-sky text-sky-ink hover:bg-sky/90">
                  <Link href="/cadastro" transitionTypes={["nav-forward"]}>
                    Criar conta <ArrowRight aria-hidden />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="border-deep-muted/30 bg-transparent text-deep-ink hover:bg-white/10 hover:text-deep-ink">
                  <Link href="/login" transitionTypes={["nav-forward"]}>Entrar</Link>
                </Button>
              </div>
            </div>
          </section>
        </main>

        <footer className="border-t border-border">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr] lg:px-8">
            <div>
              <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
                <span className="flex size-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
                  <BarChart3 aria-hidden className="size-4" />
                </span>
                AI Traffic Manager
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
                Gestão de tráfego pago com IA que explica e pede aprovação antes de agir.
              </p>
              <Badge variant="warning" className="mt-4">{DEMO_LABEL} nos dados de exemplo</Badge>
            </div>
            {[
              {
                title: "Produto",
                links: [
                  { label: "Como funciona", href: "#como-funciona" },
                  { label: "Inteligência", href: "#inteligencia" },
                  { label: "Planos", href: "#planos" },
                  { label: "Perguntas", href: "#faq" },
                ],
              },
              {
                title: "Conta",
                links: [
                  { label: "Criar conta", href: "/cadastro" },
                  { label: "Entrar", href: "/login" },
                  { label: "Recuperar senha", href: "/recuperar-senha" },
                ],
              },
              {
                title: "Plataforma",
                links: [
                  { label: "Visão geral", href: "/dashboard" },
                  { label: "Conversas", href: "/chat" },
                  { label: "Relatórios", href: "/reports" },
                  { label: "Configurações", href: "/settings" },
                ],
              },
            ].map((column) => (
              <nav key={column.title} aria-label={`Links de ${column.title}`}>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{column.title}</p>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {link.href.startsWith("#") ? (
                        <a href={link.href} className="text-muted-foreground transition-colors hover:text-foreground">{link.label}</a>
                      ) : (
                        <Link href={link.href} transitionTypes={["nav-forward"]} className="text-muted-foreground transition-colors hover:text-foreground">{link.label}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          <div aria-hidden className="overflow-hidden px-4 pt-4 sm:px-6 lg:px-8">
            <div className="atm-giant-wordmark mx-auto max-w-7xl">
              {Array.from("AI TRAFFIC").map((char, index) => (
                <span key={index} className="atm-word" style={{ "--char-index": index } as React.CSSProperties}>
                  {char === " " ? "\u00A0" : char}
                </span>
              ))}
            </div>
          </div>

          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-6 text-xs text-muted-foreground sm:px-6 lg:px-8">
            <span>© {new Date().getFullYear()} AI Traffic Manager</span>
            <span className="flex items-center gap-1.5">
              <FileText aria-hidden className="size-3" /> Interface em português brasileiro · nenhum resultado é prometido
            </span>
          </div>
        </footer>
      </div>
    </PageTransition>
  );
}

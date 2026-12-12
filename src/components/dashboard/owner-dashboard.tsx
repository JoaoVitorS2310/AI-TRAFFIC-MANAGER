"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Eye, Handshake, MousePointer2, Sparkles } from "lucide-react";
import { formatCents, formatDate, formatNumber, formatPercent } from "@/lib/format";
import type { DashboardData } from "@/lib/demo/dashboard";
import { OwnerTrendChart } from "@/components/dashboard/owner-trend-chart";
import { CampaignsTable } from "@/components/dashboard/campaigns-table";
import { Button } from "@/components/ui/button";
import { AnimatedMetric, AiBadge } from "@/components/ui/premium";
import {
  explainVariation,
  Reveal,
  statusFromVariation,
  StatusBadge,
  Term,
  type GlossaryTerm,
} from "@/components/dashboard/plain-language";

function NumberCard({
  label,
  value,
  money,
  pct,
  lowerIsBetter,
  detail,
  term,
}: {
  label: string;
  value: number;
  money: boolean;
  pct: number;
  lowerIsBetter: boolean;
  detail: string;
  term: GlossaryTerm;
}) {
  const good = lowerIsBetter ? pct < 0 : pct > 0;

  return (
    <article className="atm-surface-raised atm-lift flex flex-col rounded-2xl border border-border/80 p-6 shadow-[var(--atm-shadow-sm)] sm:p-7">
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-primary">
        <Term term={term}>{label}</Term>
      </p>
      <p className="atm-numeric atm-count mt-5 text-[1.9rem] font-semibold leading-none tracking-tight sm:text-4xl">
        <AnimatedMetric value={value} money={money} />
      </p>
      <p className={`mt-4 text-sm font-medium ${good ? "text-success" : "text-warning"}`}>
        {explainVariation(pct, lowerIsBetter)}
      </p>
      <p className="mt-auto border-t border-border/70 pt-4 text-sm leading-relaxed text-muted-foreground">{detail}</p>
    </article>
  );
}

function MoneyPath({ data }: { data: DashboardData }) {
  const impressions = data.timeseries.reduce((sum, day) => sum + day.impressions, 0);
  const clicks = data.timeseries.reduce((sum, day) => sum + day.clicks, 0);
  const leads = data.current.leads;
  const stages = [
    {
      label: "Viram seu anúncio",
      value: impressions,
      detail: "Quantas vezes o anúncio apareceu para alguém.",
      term: "impressões" as GlossaryTerm,
      icon: Eye,
    },
    {
      label: "Clicaram",
      value: clicks,
      detail: "Quantas pessoas tocaram no anúncio para saber mais.",
      term: "cliques" as GlossaryTerm,
      icon: MousePointer2,
    },
    {
      label: "Chamaram você",
      value: leads,
      detail: "Quantas pessoas entraram em contato depois de ver o anúncio.",
      term: "conversas" as GlossaryTerm,
      icon: Handshake,
    },
  ];
  const top = Math.max(impressions, 1);

  return (
    <section aria-labelledby="money-path-title" className="ctrl-card p-6 sm:p-8 lg:p-10">
      <h2 id="money-path-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
        Para onde foi seu dinheiro
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Três passos simples: alguém viu, alguém clicou, alguém chamou você.
      </p>
      <ol className="mt-7 grid gap-5 md:grid-cols-3">
        {stages.map((stage, index) => {
          const Icon = stage.icon;
          const rate = index === 0 ? null : index === 1 ? clicks / top : leads / Math.max(clicks, 1);
          return (
            <li key={stage.label} className="rounded-2xl border border-border bg-muted/30 p-5">
              <div className="flex items-center gap-2">
                <Icon aria-hidden className="size-4 text-primary" />
                <h3 className="text-sm font-semibold">
                  <Term term={stage.term}>{stage.label}</Term>
                </h3>
              </div>
              <p className="atm-numeric mt-4 text-2xl font-semibold tracking-tight">{formatNumber(stage.value)}</p>
              <p className="mt-2 min-h-10 text-sm leading-relaxed text-muted-foreground">{stage.detail}</p>
              <span aria-hidden className="mt-4 block h-1.5 w-full overflow-hidden rounded-full bg-border">
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{ width: `${Math.max(3, (stage.value / top) * 100)}%` }}
                />
              </span>
              {rate !== null && (
                <p className="mt-3 text-sm text-muted-foreground">
                  De cada 100 da etapa anterior, <strong className="text-foreground">{formatPercent(rate, 1)}</strong> chegaram aqui.
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

type Advice = { id: string; title: string; diagnosis: string; evidence: ReactNode; detail: string };

function buildAdvice(data: DashboardData): Advice[] {
  const sorted = [...data.campaigns].sort((a, b) => a.cplCents - b.cplCents);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  const impressions = data.timeseries.reduce((sum, day) => sum + day.impressions, 0);
  const clicks = data.timeseries.reduce((sum, day) => sum + day.clicks, 0);
  const clickRate = impressions > 0 ? clicks / impressions : 0;

  const advice: Advice[] = [];
  if (best) {
    advice.push({
      id: "best",
      title: "Siga com o que já está funcionando",
      diagnosis: `A campanha “${best.name}” está trazendo conversas pelo menor custo.`,
      evidence: <>{formatCents(best.cplCents)} por conversa · {formatNumber(best.leads)} conversas</>,
      detail: "Manter o investimento dessa campanha costuma ser mais seguro do que mudar tudo de uma vez. Qualquer ajuste ainda precisa da sua aprovação.",
    });
  }
  if (worst && worst.id !== best?.id) {
    advice.push({
      id: "worst",
      title: "Dê uma olhada na campanha mais cara",
      diagnosis: `A campanha “${worst.name}” está custando mais caro por conversa do que as outras.`,
      evidence: <>{formatCents(worst.cplCents)} por conversa · {formatNumber(worst.leads)} conversas</>,
      detail: "Antes de mexer no valor, vale conferir o anúncio e o público dessa campanha. A IA pode ajudar a comparar com as demais.",
    });
  }
  if (impressions > 0) {
    advice.push({
      id: "clicks",
      title: "Poucas pessoas clicaram no anúncio",
      diagnosis: "De cada 100 pessoas que viram o anúncio, poucas foram até o clique.",
      evidence: <>{formatPercent(clickRate, 1)} de <Term term="CTR">cliques</Term> no período</>,
      detail: "Isso pode dizer que o anúncio não chamou atenção. Testar outra imagem ou texto é uma hipótese — não uma conclusão.",
    });
  }
  return advice.slice(0, 3);
}

function NextSteps({ data }: { data: DashboardData }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const advice = buildAdvice(data);

  return (
    <section id="o-que-fazer-agora" aria-labelledby="next-steps-title" className="scroll-mt-24">
      <h2 id="next-steps-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
        O que fazer agora
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Três sugestões baseadas apenas nos números deste período. Nada é aplicado sem sua aprovação.
      </p>
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {advice.map((item, index) => (
          <article key={item.id} className="ctrl-card atm-surface flex flex-col rounded-2xl p-6">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-primary">Prioridade {index + 1}</p>
            <h3 className="mt-4 text-base font-semibold leading-snug">{item.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.diagnosis}</p>
            <p className="mt-4 rounded-xl bg-muted/60 p-4 text-sm leading-relaxed">{item.evidence}</p>
            <button
              type="button"
              aria-expanded={openId === item.id}
              aria-controls={`advice-${item.id}`}
              onClick={() => setOpenId((current) => (current === item.id ? null : item.id))}
              className="mt-5 inline-flex items-center gap-1.5 self-start rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Entender melhor
              <ChevronDown aria-hidden className={`size-4 transition-transform ${openId === item.id ? "rotate-180" : ""}`} />
            </button>
            {openId === item.id && (
              <p id={`advice-${item.id}`} className="mt-4 border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">
                {item.detail}
              </p>
            )}
            <p className="mt-auto pt-6">
              <Link href="/ai" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline">
                Perguntar à IA <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

function CampaignsSimplified({ data }: { data: DashboardData }) {
  const [expanded, setExpanded] = useState(false);
  const maxCpl = Math.max(...data.campaigns.map((campaign) => campaign.cplCents), 1);

  return (
    <section aria-labelledby="campaigns-title" className="ctrl-card p-6 sm:p-8 lg:p-10">
      <h2 id="campaigns-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
        Suas campanhas, sem complicação
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Custo por conversa e quantidade de conversas de cada uma.
      </p>
      <ul className="mt-6 space-y-4">
        {data.campaigns.map((campaign) => (
          <li key={campaign.id} className="rounded-2xl border border-border bg-muted/30 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="truncate font-medium" title={campaign.name}>{campaign.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {campaign.status === "ACTIVE" ? "Rodando agora" : "Pausada"} ·{" "}
                  <Term term="conjunto de anúncios">campanha</Term>
                </p>
              </div>
              <div className="text-right">
                <p className="atm-numeric font-semibold tabular-nums">{formatCents(campaign.cplCents)}</p>
                <p className="text-sm text-muted-foreground">por conversa · {formatNumber(campaign.leads)} conversas</p>
              </div>
            </div>
            <span aria-hidden className="mt-4 block h-1.5 w-full overflow-hidden rounded-full bg-border">
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: `${Math.max(8, (campaign.cplCents / maxCpl) * 100)}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted-foreground">Barra menor = conversa mais barata.</p>

      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="campaigns-details"
        onClick={() => setExpanded((value) => !value)}
        className="mt-6 inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {expanded ? "Ocultar detalhes" : "Ver detalhes"}
        <ChevronDown aria-hidden className={`size-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && (
        <div id="campaigns-details" className="mt-5">
          <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
            <Term term="CTR">CTR</Term>: de cada 100 pessoas que viram, quantas clicaram.{" "}
            <Term term="impressões">Impressões</Term>: quantas vezes o anúncio apareceu.{" "}
            <Term term="cliques">Cliques</Term>: quantas pessoas tocaram no anúncio.
          </p>
          <CampaignsTable campaigns={data.campaigns} />
        </div>
      )}
    </section>
  );
}

function Glossary() {
  const terms: GlossaryTerm[] = ["investimento", "conversas", "custo por conversa", "impressões", "cliques", "CTR", "CPM"];
  return (
    <section aria-labelledby="glossary-title" className="ctrl-card p-6 sm:p-8">
      <h2 id="glossary-title" className="text-base font-semibold">
        Palavras que aparecem por aqui
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">Passe o mouse ou use o teclado em cada termo para ver a explicação.</p>
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm">
        {terms.map((term) => (
          <li key={term}><Term term={term} /></li>
        ))}
      </ul>
    </section>
  );
}

/** Dashboard em linguagem de dono de negócio: resumo → detalhe → técnico. */
export function OwnerDashboard({ data }: { data: DashboardData }) {
  const status = statusFromVariation(data.variation.cplPct);
  const periodLabel =
    data.period.start === data.period.end
      ? formatDate(data.period.start)
      : `${formatDate(data.period.start)} a ${formatDate(data.period.end)}`;

  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      <Reveal index={0}>
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-primary">Seu resumo</p>
            <h1 className="atm-display mt-3 text-3xl sm:text-4xl lg:text-5xl">Olá! Veja como foi o seu período</h1>
            <p className="mt-3 text-sm text-muted-foreground">{periodLabel} · últimos 30 dias</p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1 text-xs font-medium text-primary">
              <Sparkles aria-hidden className="size-3.5" /> Modo iniciante · passo a passo e glossário
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span
              title="O período é fixo enquanto os dados são de demonstração."
              className="inline-flex h-11 cursor-not-allowed items-center rounded-full border border-border bg-card px-5 text-sm text-muted-foreground"
              aria-disabled="true"
            >
              Últimos 30 dias
            </span>
            <Button asChild>
              <Link href="/campanha/nova">Criar minha primeira campanha com a IA <ArrowRight aria-hidden /></Link>
            </Button>
          </div>
        </header>
      </Reveal>

      <Reveal index={1}>
        <section aria-labelledby="status-title" className="atm-surface-raised atm-hairline-top relative overflow-hidden rounded-3xl border border-border/80 p-6 shadow-[var(--atm-shadow-sm)] sm:p-10 lg:p-12">
          <div aria-hidden className="atm-ambient pointer-events-none absolute inset-0" />
          <div className="relative">
            <p id="status-title" className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-primary">
              <AiBadge>Leitura da IA</AiBadge>
              Em uma frase
            </p>
            <p className="mt-5 max-w-4xl text-lg font-medium leading-relaxed text-balance sm:text-xl lg:text-2xl">
              Nos últimos 30 dias você investiu <strong className="text-primary">{formatCents(data.current.spendCents)}</strong> e recebeu{" "}
              <strong className="text-primary">{formatNumber(data.current.leads)} conversas</strong>. Cada conversa custou{" "}
              <strong className="text-primary">{formatCents(data.current.cplCents)}</strong>.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-4 border-t border-border/70 pt-6">
              <StatusBadge tone={status.tone} label={status.label} />
              <p className="text-sm leading-relaxed text-muted-foreground">{status.explanation} Comparado com o período anterior.</p>
              <Button asChild size="sm">
                <Link href="#o-que-fazer-agora">O que fazer agora? <ArrowRight aria-hidden /></Link>
              </Button>
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal index={2}>
        <section aria-label="Três números principais" className="grid gap-6 lg:grid-cols-3">
          <NumberCard label="Investimento" value={data.current.spendCents} money pct={data.variation.spendPct} lowerIsBetter={false} detail="Todo o dinheiro gasto em anúncios no período." term="investimento" />
          <NumberCard label="Conversas recebidas" value={data.current.leads} money={false} pct={data.variation.leadsPct} lowerIsBetter={false} detail="Pessoas que chamaram você depois de ver o anúncio." term="conversas" />
          <NumberCard label="Custo por conversa" value={data.current.cplCents} money pct={data.variation.cplPct} lowerIsBetter detail="Quanto você gastou, em média, para receber cada chamada." term="custo por conversa" />
        </section>
      </Reveal>

      <Reveal index={3}>
        <section aria-labelledby="trend-title" className="ctrl-card p-6 sm:p-8 lg:p-10">
          <h2 id="trend-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
            Como andaram o investimento e as conversas
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Cada ponto é um dia. Passe o mouse sobre o gráfico para ver os valores.
          </p>
          <div className="mt-8"><OwnerTrendChart data={data.timeseries} /></div>
        </section>
      </Reveal>

      <Reveal index={4}><MoneyPath data={data} /></Reveal>

      <Reveal index={5}><NextSteps data={data} /></Reveal>

      <Reveal index={6}><CampaignsSimplified data={data} /></Reveal>

      <Reveal index={7}>
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <Sparkles aria-hidden className="size-4 text-primary" />
          <span>Quer entender algum número? Pergunte à IA em linguagem simples.</span>
          <Link href="/chat/assistente" className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline">
            Abrir assistente <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </div>
      </Reveal>

      <Reveal index={8}><Glossary /></Reveal>
    </div>
  );
}

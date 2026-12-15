import Link from "next/link";
import { ClipboardCheck, Link2, UserRound, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { CurrentLine } from "@/components/ui/current-line";
import { formatDate } from "@/lib/format";
import type { AnalyticsContext } from "@/server/services/metrics";
import type { CompanyProfileView } from "@/server/services/company-profile";
import { AiReading } from "./ai-reading";
import { AttentionList, type AttentionItem } from "./attention-list";
import { MetricStrip } from "./metric-strip";

export type ResumeInsight = {
  id: string;
  title: string;
  description: string;
  severity: string;
  evidenceJson: unknown;
  recommendationJson: unknown;
  contextJson?: unknown;
  createdAt: Date;
};

type SubscriptionView = {
  status: string;
  trialEndsAt: Date | null;
  currentPeriodEnd: Date | null;
} | null;

type ResumeDashboardProps = {
  analytics: AnalyticsContext;
  profile: CompanyProfileView | null;
  insights: ResumeInsight[];
  metaConnected: boolean;
  /** A conexão existe, mas o token venceu: a ação é reconectar, não conectar. */
  metaTokenExpired?: boolean;
  subscription: SubscriptionView;
  pendingProposals: number;
  updatedAt: string;
  /** Primeiro nome de quem está logado. Sem nome, a saudação fica só na hora do dia. */
  firstName?: string;
};

type PlanIssue = "past_due" | "canceled" | "trial_ended";

const dayMonth = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

const quietLink =
  "inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function shortDay(iso: string) {
  return dayMonth.format(new Date(`${iso}T12:00:00`));
}

function greetingFor(hour: number) {
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function planIssue(subscription: SubscriptionView, now: number): PlanIssue | null {
  if (!subscription) return null;
  if (subscription.status === "PAST_DUE") return "past_due";
  if (
    subscription.status === "CANCELED" &&
    (!subscription.currentPeriodEnd || subscription.currentPeriodEnd.getTime() <= now)
  ) {
    return "canceled";
  }
  if (
    subscription.status === "TRIALING" &&
    subscription.trialEndsAt &&
    subscription.trialEndsAt.getTime() <= now
  ) {
    return "trial_ended";
  }
  return null;
}

function planLabel(subscription: SubscriptionView, now: number) {
  if (!subscription) return "Sem plano ativo";
  if (subscription.status === "PAST_DUE") return "Pagamento pendente";
  if (subscription.status === "CANCELED") {
    return subscription.currentPeriodEnd && subscription.currentPeriodEnd.getTime() > now
      ? `Ativo até ${formatDate(subscription.currentPeriodEnd)}`
      : "Encerrado";
  }
  if (subscription.status === "TRIALING" && subscription.trialEndsAt) {
    return subscription.trialEndsAt.getTime() > now
      ? `Teste até ${formatDate(subscription.trialEndsAt)}`
      : "Teste encerrado";
  }
  if (subscription.currentPeriodEnd) {
    return `Ativo até ${formatDate(subscription.currentPeriodEnd)}`;
  }
  return subscription.status === "TRIALING" ? "Em teste" : "Ativo";
}

/** Resumo honesto: números só aparecem quando vêm de dados reais da Meta. */
export function ResumeDashboard({
  analytics,
  profile,
  insights,
  metaConnected,
  metaTokenExpired = false,
  subscription,
  pendingProposals,
  updatedAt,
  firstName = "",
}: ResumeDashboardProps) {
  const isReal = analytics.source === "meta";
  const nowNumber = Date.now();
  const planProblem = planIssue(subscription, nowNumber);

  const badge: { label: string; variant: "success" | "warning" | "outline" } = !metaConnected
    ? { label: "Aguardando conexão", variant: "outline" }
    : isReal
      ? { label: "Meta conectada", variant: "success" }
      : { label: "Demonstração", variant: "warning" };

  const attention: AttentionItem[] = [];
  if (!metaConnected) {
    attention.push({
      id: "meta",
      title: metaTokenExpired ? "Sua conexão com a Meta expirou" : "Conecte sua conta Meta",
      reason: metaTokenExpired
        ? "A autorização venceu e o painel parou de receber números. Reconectar leva menos de um minuto."
        : "Enquanto não houver conexão, o painel não recebe investimento, leads nem custo por lead reais.",
      action: metaTokenExpired ? "Reconectar conta Meta" : "Conectar conta Meta",
      href: "/conta/meta",
      icon: Link2,
    });
  }
  if (planProblem === "past_due") {
    attention.push({
      id: "plano",
      title: "Regularize o pagamento do plano",
      reason: "O pagamento está pendente e o acesso ao painel pode ser interrompido.",
      action: "Ver plano e pagamento",
      href: "/saldo",
      icon: Wallet,
    });
  } else if (planProblem === "canceled") {
    attention.push({
      id: "plano",
      title: "Seu plano terminou",
      reason: "O período contratado acabou. Reativar mantém campanhas e análises rodando.",
      action: "Reativar plano",
      href: "/saldo",
      icon: Wallet,
    });
  } else if (planProblem === "trial_ended") {
    attention.push({
      id: "plano",
      title: "Seu teste grátis terminou",
      reason: "Escolha um plano para continuar com campanhas, insights e relatórios.",
      action: "Escolher plano",
      href: "/saldo",
      icon: Wallet,
    });
  }
  if (pendingProposals > 0) {
    attention.push({
      id: "propostas",
      title: `${pendingProposals} ${pendingProposals === 1 ? "proposta aguarda" : "propostas aguardam"} sua aprovação`,
      reason:
        "A IA preparou ajustes nas campanhas. Revisar leva poucos minutos e evita gasto parado.",
      action: "Revisar propostas",
      href: "/optimizations",
      icon: ClipboardCheck,
    });
  }
  if (!profile?.completed) {
    attention.push({
      id: "perfil",
      title: "Complete o perfil da empresa",
      reason: "Cidades, objetivo e investimento mensal orientam as análises da IA.",
      action: "Completar perfil",
      href: "/boas-vindas",
      icon: UserRound,
    });
  }

  const visibleAttention = attention.slice(0, 3);

  const activeCampaigns = isReal
    ? analytics.campaigns.filter((campaign) => campaign.status === "ACTIVE").length
    : 0;
  const points = visibleAttention.length;
  const pointsLabel = points === 1 ? "ponto de atenção" : "pontos de atenção";

  let stateSentence: string;
  if (isReal) {
    const campaignsPart =
      activeCampaigns > 0
        ? `${activeCampaigns} ${activeCampaigns === 1 ? "campanha ativa" : "campanhas ativas"}`
        : "Nenhuma campanha ativa no período";
    stateSentence =
      points > 0 ? `${campaignsPart} e ${points} ${pointsLabel}.` : `${campaignsPart}.`;
  } else if (metaConnected) {
    stateSentence = "Sua conta Meta está conectada, mas ainda sem métricas no período.";
  } else {
    stateSentence = "Sua conta Meta ainda não está conectada.";
  }

  const insight =
    insights.find((item) => {
      const context = item.contextJson as { source?: unknown } | null;
      return context?.source !== "demo";
    }) ?? null;

  const nextStep = (() => {
    if (planProblem === "past_due") {
      return {
        title: "Regularize o pagamento",
        body: "Enquanto o pagamento estiver pendente, o acesso pode ser interrompido.",
        action: "Ver plano e pagamento",
        href: "/saldo",
      };
    }
    if (planProblem === "canceled") {
      return {
        title: "Reative seu plano",
        body: "O período contratado acabou. Reativar mantém campanhas e análises rodando.",
        action: "Reativar plano",
        href: "/saldo",
      };
    }
    if (planProblem === "trial_ended") {
      return {
        title: "Escolha seu plano",
        body: "O teste terminou. Um plano libera campanhas, insights e relatórios.",
        action: "Ver planos",
        href: "/saldo",
      };
    }
    if (!metaConnected) {
      return {
        title: metaTokenExpired ? "Reconecte a conta Meta" : "Conecte a conta Meta",
        body: metaTokenExpired
          ? "A autorização venceu; reconectar volta a alimentar o painel com números reais."
          : "Sem a conexão não há números reais para acompanhar nem para a IA analisar.",
        action: metaTokenExpired ? "Reconectar conta Meta" : "Conectar conta Meta",
        href: "/conta/meta",
      };
    }
    if (pendingProposals > 0) {
      return {
        title: "Revise as propostas abertas",
        body: `${pendingProposals} ${pendingProposals === 1 ? "proposta espera" : "propostas esperam"} sua decisão para virar ajuste nas campanhas.`,
        action: "Revisar propostas",
        href: "/optimizations",
      };
    }
    if (!profile?.completed) {
      return {
        title: "Complete o perfil da empresa",
        body: "É o contexto que a IA usa antes de recomendar qualquer mudança.",
        action: "Completar perfil",
        href: "/boas-vindas",
      };
    }
    if (isReal) {
      return {
        title: "Criar a próxima campanha",
        body: "A conta está conectada e sem pendências abertas neste momento.",
        action: "Criar campanha",
        href: "/campanha/nova",
      };
    }
    return {
      title: "Aguardar a primeira sincronização",
      body: "A conta Meta está conectada; os números do período aparecem após a próxima leitura.",
      action: "Ver conexões",
      href: "/conta/meta",
    };
  })();

  const metaAccountLabel = metaConnected
    ? "Conectada"
    : metaTokenExpired
      ? "Conexão expirada"
      : "Não conectada";
  const accountPlanLabel = planLabel(subscription, nowNumber);
  const period = `${shortDay(analytics.period.start)} a ${shortDay(analytics.period.end)}`;

  return (
    <div className="flex flex-col gap-10">
      <Reveal as="header" delay={0}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between lg:gap-12">
          <div className="min-w-0">
            <h1
              tabIndex={-1}
              className="rounded-sm text-[1.65rem] font-semibold leading-tight tracking-[-0.02em] text-balance focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {greetingFor(new Date().getHours())}
              {firstName ? `, ${firstName}` : ""}
            </h1>
            <p className="mt-2 max-w-[58ch] text-base leading-relaxed text-muted-foreground">
              {stateSentence}
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant={badge.variant} className="text-[0.875rem]">
                {badge.label}
              </Badge>
              <p className="text-[0.875rem] text-muted-foreground">Atualizado às {updatedAt}</p>
            </div>
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href={metaConnected ? "/campanha/nova" : "/conta/meta"}>
                {metaConnected ? "Criar campanha" : "Conectar conta Meta"}
              </Link>
            </Button>
          </div>
        </div>
        <CurrentLine />
      </Reveal>

      <Reveal delay={0.06}>
        <MetricStrip analytics={analytics} />
      </Reveal>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <div className="flex min-w-0 flex-col gap-10">
          <Reveal delay={0.12}>
            <AttentionList items={visibleAttention} />
          </Reveal>
          <Reveal delay={0.18}>
            <AiReading insight={insight} metaConnected={metaConnected} />
          </Reveal>
        </div>

        <aside aria-label="Próximo passo e sua conta" className="flex flex-col gap-8">
          {nextStep.href !== visibleAttention[0]?.href && (
            <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
              <h2 className="text-base font-semibold">Próximo passo</h2>
              <p className="text-base font-medium leading-snug">{nextStep.title}</p>
              <p className="max-w-[52ch] text-base leading-relaxed text-muted-foreground">
                {nextStep.body}
              </p>
              <Link href={nextStep.href} className={`${quietLink} mt-1`}>
                {nextStep.action}
              </Link>
            </section>
          )}

          <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
            <h2 className="text-base font-semibold">Sua conta</h2>
            <dl className="divide-y divide-border border-y border-border text-sm">
              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Conta Meta</dt>
                <dd className="flex items-center gap-2 text-right font-medium">
                  <span
                    aria-hidden
                    className={
                      metaConnected
                        ? "size-2 rounded-full bg-success"
                        : "size-2 rounded-full bg-warning"
                    }
                  />
                  {metaAccountLabel}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="text-muted-foreground">Plano</dt>
                <dd className="text-right font-medium">{accountPlanLabel}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <Link href="/conta/meta" className={quietLink}>
                Gerenciar conexão
              </Link>
              <Link href="/saldo" className={quietLink}>
                Ver plano
              </Link>
            </div>
          </section>

          <section className="flex flex-col gap-2 rounded-2xl border border-border bg-surface-2 p-6">
            <h2 className="text-base font-semibold">Precisa de ajuda?</h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              Explicamos cada passo em linguagem simples, sem termos técnicos.
            </p>
            <Link href="/ajuda/meta-ads" className={quietLink}>
              Como conectar a Meta
            </Link>
            <Link href="/contato" className={quietLink}>
              Falar com o suporte
            </Link>
          </section>
        </aside>
      </div>

      <footer className="border-t border-border pt-5 text-[0.875rem] leading-relaxed text-muted-foreground">
        {isReal
          ? `Fonte dos dados: API da Meta Ads, período de ${period}. Última leitura às ${updatedAt}.`
          : "Fonte dos dados: nenhuma métrica da conta Meta foi lida neste período. Nada nesta página é estimado ou preenchido com exemplo."}
      </footer>
    </div>
  );
}

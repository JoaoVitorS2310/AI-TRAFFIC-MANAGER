import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Check, ClipboardCheck, Link2, Sparkles, UserRound, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { formatCents, formatDate, formatNumber, formatPercent } from "@/lib/format";
import type { AnalyticsContext } from "@/server/services/metrics";
import type { CompanyProfileView } from "@/server/services/company-profile";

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

type ResumeDashboardProps = {
  analytics: AnalyticsContext;
  profile: CompanyProfileView | null;
  insights: ResumeInsight[];
  metaConnected: boolean;
  subscription: { status: string; trialEndsAt: Date | null; currentPeriodEnd: Date | null } | null;
  pendingProposals: number;
  updatedAt: string;
};

type AttentionItem = {
  id: string;
  text: string;
  action: string;
  href: string;
  icon: LucideIcon;
};

const evidenceLabels: Record<string, string> = {
  campaignName: "Campanha",
  cplCents: "Custo por conversa",
  medianCplCents: "Mediana",
  overallCplCents: "Mediana geral",
  bestCplCents: "Melhor custo",
  worstCplCents: "Pior custo",
  ratio: "Relação",
  leads: "Conversas",
  spendCents: "Investimento",
  ctr: "CTR",
  medianCtr: "Mediana do CTR",
  clicks: "Cliques",
  impressions: "Impressões",
  location: "Local",
  bestAd: "Melhor anúncio",
  worstAd: "Pior anúncio",
};

function shortEvidence(evidence: unknown): string {
  if (!evidence || typeof evidence !== "object") return "Não disponível";
  const entries = Object.entries(evidence as Record<string, unknown>)
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .slice(0, 3);
  if (entries.length === 0) return "Não disponível";
  return entries
    .map(([key, value]) => {
      const label =
        evidenceLabels[key] ??
        key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
      if (key.endsWith("Cents") && typeof value === "number") return `${label}: ${formatCents(value)}`;
      if ((key === "ctr" || key === "medianCtr") && typeof value === "number") {
        return `${label}: ${formatPercent(value)}`;
      }
      return `${label}: ${String(value)}`;
    })
    .join(", ");
}

function shortRecommendation(value: unknown): string {
  const candidate = value && typeof value === "object" ? (value as { text?: unknown }).text : null;
  const text = typeof candidate === "string" ? candidate : "";
  if (!text) return "Sem recomendação registrada.";
  return text.length > 150 ? `${text.slice(0, 149)}…` : text;
}

function planNeedsAttention(
  subscription: ResumeDashboardProps["subscription"],
  now: number,
): boolean {
  if (!subscription) return false;
  if (subscription.status === "PAST_DUE") return true;
  if (
    subscription.status === "CANCELED" &&
    (!subscription.currentPeriodEnd || subscription.currentPeriodEnd.getTime() <= now)
  ) {
    return true;
  }
  return Boolean(subscription.trialEndsAt && subscription.trialEndsAt.getTime() <= now);
}

/** Resumo honesto: números só aparecem quando vêm de dados reais da Meta. */
export function ResumeDashboard({
  analytics,
  profile,
  insights,
  metaConnected,
  subscription,
  pendingProposals,
  updatedAt,
}: ResumeDashboardProps) {
  const isReal = analytics.source === "meta";
  const sourceLabel =
    analytics.source === "meta"
      ? "Conectado"
      : analytics.source === "demo"
        ? "DEMONSTRAÇÃO"
        : "Aguardando conexão";
  const sourceVariant = isReal ? "success" : analytics.source === "demo" ? "warning" : "outline";

  const stats = [
    {
      label: "Investimento",
      value: isReal ? formatCents(analytics.totals.spendCents) : "—",
    },
    {
      label: "Conversas",
      value: isReal ? formatNumber(analytics.totals.leads) : "—",
    },
    {
      label: "Custo por conversa",
      value: isReal ? formatCents(analytics.totals.cplCents) : "—",
    },
  ];

  const insight = insights.find((item) => {
    const context = item.contextJson as { source?: unknown } | null;
    return context?.source !== "demo";
  });
  const urgent = insight?.severity === "HIGH" || insight?.severity === "CRITICAL";

  const attention: AttentionItem[] = [];
  if (!profile?.completed) {
    attention.push({
      id: "perfil",
      text: "Complete o perfil da empresa para deixar as respostas da IA mais úteis.",
      action: "Completar perfil",
      href: "/boas-vindas",
      icon: UserRound,
    });
  }
  if (!metaConnected) {
    attention.push({
      id: "meta",
      text: "Conecte a conta Meta para acompanhar métricas reais.",
      action: "Conectar Meta",
      href: "/conta/meta",
      icon: Link2,
    });
  }
  if (planNeedsAttention(subscription, Date.now())) {
    attention.push({
      id: "plano",
      text: "Seu plano ou teste venceu. Regularize para continuar usando o painel.",
      action: "Ver plano",
      href: "/saldo",
      icon: Wallet,
    });
  }
  if (pendingProposals > 0) {
    attention.push({
      id: "propostas",
      text: `${formatNumber(pendingProposals)} ${pendingProposals === 1 ? "proposta aguarda" : "propostas aguardam"} sua aprovação.`,
      action: "Revisar propostas",
      href: "/optimizations",
      icon: ClipboardCheck,
    });
  }

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Resumo do seu negócio"
        description={`Período: ${formatDate(`${analytics.period.start}T12:00:00`)} a ${formatDate(`${analytics.period.end}T12:00:00`)}`}
        badge={<Badge variant={sourceVariant}>{sourceLabel}</Badge>}
      />

      <section aria-labelledby="resumo-title" className="flex flex-col gap-4">
        <h2 id="resumo-title" className="text-lg font-semibold tracking-[-0.01em]">
          Resumo do seu negócio
        </h2>
        <Card className="overflow-hidden">
          <dl className="grid divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {stats.map((stat) => (
              <div key={stat.label} className="p-5 sm:p-6">
                <dt className="text-xs font-medium text-muted-foreground">{stat.label}</dt>
                <dd className="mt-2 text-2xl font-semibold tabular-nums tracking-[-0.02em]">
                  {stat.value}
                </dd>
                {!isReal && <p className="mt-1 text-xs text-muted-foreground">Aguardando dados da conta Meta</p>}
              </div>
            ))}
          </dl>
        </Card>
      </section>

      <section aria-labelledby="insights-title" className="flex flex-col gap-4">
        <h2 id="insights-title" className="text-lg font-semibold tracking-[-0.01em]">
          Insights da IA
        </h2>
        {insight ? (
          <Card role={urgent ? "alert" : undefined} className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-3">
              {urgent && <Badge variant="destructive">Requer atenção</Badge>}
              <span className="text-xs text-muted-foreground">{formatDate(insight.createdAt)}</span>
            </div>
            <h3 className="mt-3 text-base font-semibold text-balance">{insight.title}</h3>
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground text-pretty">
              {insight.description}
            </p>
            <dl className="mt-4 grid gap-4 border-t border-border pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Evidência</dt>
                <dd className="mt-1 text-pretty">{shortEvidence(insight.evidenceJson)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Recomendação</dt>
                <dd className="mt-1 text-pretty">{shortRecommendation(insight.recommendationJson)}</dd>
              </div>
            </dl>
            <Link
              href="/ai"
              transitionTypes={["nav-forward"]}
              className="mt-4 inline-flex rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ver insights
            </Link>
          </Card>
        ) : (
          <EmptyState
            icon={Sparkles}
            title="Nenhum insight com dados reais ainda"
            description="Insights aparecem aqui quando houver métricas da conta Meta para analisar."
            action={
              <Button variant="outline" size="sm" asChild>
                <Link href="/ai" transitionTypes={["nav-forward"]}>Ver insights</Link>
              </Button>
            }
          />
        )}
      </section>

      <section aria-labelledby="attention-title" className="flex flex-col gap-4">
        <h2 id="attention-title" className="text-lg font-semibold tracking-[-0.01em]">
          O que precisa da sua atenção
        </h2>
        {attention.length === 0 ? (
          <p className="flex items-center gap-2 rounded-lg border border-border bg-card p-5 text-sm">
            <Check aria-hidden className="size-4 shrink-0 text-success" />
            Nada precisa da sua atenção agora.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
            {attention.slice(0, 3).map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-5">
                <p className="flex items-start gap-3 text-sm text-pretty">
                  <item.icon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                  {item.text}
                </p>
                <Link
                  href={item.href}
                  transitionTypes={["nav-forward"]}
                  className="rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.action}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="border-t border-border pt-4 text-xs text-muted-foreground">
        Fonte: {isReal ? "Meta Ads" : "conexão com a Meta pendente"} · atualizado às {updatedAt}
      </footer>
    </div>
  );
}

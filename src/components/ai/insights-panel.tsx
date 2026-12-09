"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  CheckCircle2,
  ClipboardList,
  GitBranch,
  Lightbulb,
  MessageSquareText,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";

export type InsightView = {
  id: string;
  type: string;
  severity: string;
  title: string;
  description: string;
  evidenceJson: unknown;
  recommendationJson: unknown;
  contextJson: unknown;
  campaignLabel: string | null;
  proposalCount: number;
};

const severityVariant = {
  LOW: "default",
  MEDIUM: "warning",
  HIGH: "destructive",
  CRITICAL: "destructive",
} as const;

const typeLabel: Record<string, string> = {
  HIGH_CPL: "CPL elevado",
  LOW_CTR: "CTR baixo",
  CREATIVE_FATIGUE: "Fadiga de criativo",
  BUDGET_OPPORTUNITY: "Oportunidade de orçamento",
  GEO_MISMATCH: "Segmentação geográfica",
};

const chain = [
  { icon: ClipboardList, label: "Evidência" },
  { icon: GitBranch, label: "Diagnóstico" },
  { icon: Lightbulb, label: "Recomendação" },
  { icon: CheckCircle2, label: "Aprovação humana" },
];

function evidenceLabel(key: string) {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .toLowerCase();
}

export function InsightsPanel({
  insights,
  campaigns,
  isDemo,
  mode,
}: {
  insights: InsightView[];
  campaigns: Array<{ id: string; name: string }>;
  isDemo: boolean;
  mode: "llm" | "rules";
}) {
  const router = useRouter();
  const [campaignId, setCampaignId] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const high = useMemo(
    () => insights.filter((item) => item.severity === "HIGH" || item.severity === "CRITICAL").length,
    [insights],
  );

  async function analyze() {
    setLoading("analyze");
    setMessage(null);
    try {
      const response = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId: campaignId || null }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Falha na análise");
      setMessage(
        `${payload.summary} ${payload.saved} insight(s) salvo(s). ${payload.mode === "llm" ? "Explicações refinadas pelo modelo." : "Análise determinística."}`,
      );
      router.refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível analisar.");
    } finally {
      setLoading(null);
    }
  }

  async function generateProposal(insightId: string) {
    setLoading(insightId);
    setMessage(null);
    try {
      const response = await fetch("/api/optimizations/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ insightId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Falha ao gerar proposta");
      setMessage(payload.reason ?? `${payload.created} proposta(s) gerada(s).`);
      router.refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível gerar a proposta.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {isDemo && (
        <Alert variant="warning" title="DEMONSTRAÇÃO">
          A IA está lendo dados fictícios gerados localmente. Nenhuma conta da Meta foi conectada.
        </Alert>
      )}
      <Alert variant="info">
        {mode === "llm"
          ? `Gemini grátis (nível Free), especializado em tráfego pago, com validação dos números de evidência.`
          : "Modo determinístico: regras explícitas sobre as métricas. Configure GEMINI_API_KEY para ativar o modelo gratuito."}
      </Alert>

      <Card className="atm-surface relative overflow-hidden">
        <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-success to-transparent" />
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles aria-hidden className="size-4 text-primary" /> Analisar campanhas
            </CardTitle>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Escolha uma campanha ou analise o conjunto completo. Cada análise fica salva no histórico.
            </p>
          </div>
          <Badge variant="outline">{campaigns.length} campanha(s)</Badge>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1 space-y-1.5">
            <label htmlFor="campaign-select" className="text-sm font-medium">Campanha</label>
            <select
              id="campaign-select"
              value={campaignId}
              onChange={(event) => setCampaignId(event.target.value)}
              className="h-10 w-full rounded-sm border border-input bg-card px-3 text-sm"
            >
              <option value="">Todas as campanhas</option>
              {campaigns.map((campaign) => (
                <option key={campaign.id} value={campaign.id}>{campaign.name}</option>
              ))}
            </select>
          </div>
          <Button onClick={analyze} loading={loading === "analyze"}>
            {loading !== "analyze" && <RefreshCw aria-hidden />}
            Analisar e salvar
          </Button>
        </CardContent>
      </Card>

      {message && <Alert variant="info" role="status">{message}</Alert>}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Insights salvos", value: insights.length, icon: Bot },
          { label: "Alta severidade", value: high, icon: Sparkles },
          { label: "Modo de análise", value: mode === "llm" ? "Gemini" : "Regras", icon: ClipboardList },
        ].map((item, index) => (
          <Card key={item.label} className="atm-surface atm-lift flex items-center gap-4 p-4" style={{ "--stagger-index": index } as React.CSSProperties}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <item.icon aria-hidden className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-muted-foreground">{item.label}</span>
              <span className="mt-1 block text-xl font-semibold tabular-nums">{item.value}</span>
            </span>
          </Card>
        ))}
      </div>

      <ol className="flex flex-wrap items-center gap-x-2 gap-y-3 rounded-xl border border-border bg-card/70 px-4 py-3 text-xs text-muted-foreground">
        {chain.map((step, index) => (
          <li key={step.label} className="flex items-center gap-2">
            {index > 0 && <span aria-hidden className="mx-1 text-border-strong">→</span>}
            <span className="flex size-6 items-center justify-center rounded-full bg-primary-soft text-primary">
              <step.icon aria-hidden className="size-3.5" />
            </span>
            <span className="font-medium text-foreground">{step.label}</span>
          </li>
        ))}
      </ol>

      {insights.length === 0 ? (
        <EmptyState
          icon={Bot}
          title="Nenhum insight salvo ainda"
          description="Escolha uma campanha e clique em “Analisar e salvar” para criar o primeiro diagnóstico."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {insights.map((insight, index) => {
            const recommendation =
              insight.recommendationJson && typeof insight.recommendationJson === "object"
                ? String((insight.recommendationJson as { text?: string }).text ?? "")
                : "";
            const evidence = insight.evidenceJson && typeof insight.evidenceJson === "object"
              ? insight.evidenceJson as Record<string, unknown>
              : {};
            return (
              <Card key={insight.id} className="atm-stagger atm-surface relative flex flex-col overflow-hidden transition-shadow duration-200 hover:shadow-md" style={{ "--stagger-index": Math.min(index, 6) } as React.CSSProperties}>
                <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${
                  insight.severity === "HIGH" || insight.severity === "CRITICAL"
                    ? "bg-destructive"
                    : insight.severity === "MEDIUM"
                      ? "bg-warning"
                      : "bg-success"
                }`} />
                <CardHeader className="pl-7">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={severityVariant[insight.severity as keyof typeof severityVariant] ?? "default"}>{insight.severity}</Badge>
                    <Badge variant="outline">{typeLabel[insight.type] ?? insight.type}</Badge>
                    {insight.campaignLabel && <Badge variant="primary">{insight.campaignLabel}</Badge>}
                  </div>
                  <CardTitle className="mt-3 leading-snug">{insight.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-4 pl-7">
                  <p className="text-sm leading-relaxed text-muted-foreground">{insight.description}</p>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-md border border-border/70 bg-muted/60 p-3 text-xs">
                    {Object.entries(evidence).slice(0, 6).map(([key, value]) => (
                      <div key={key} className="min-w-0">
                        <dt className="truncate capitalize text-muted-foreground" title={key}>{evidenceLabel(key)}</dt>
                        <dd className="truncate font-semibold tabular-nums" title={String(value)}>{String(value)}</dd>
                      </div>
                    ))}
                  </dl>
                  {recommendation && (
                    <p className="flex gap-2 border-t border-border pt-4 text-sm">
                      <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{recommendation}</span>
                    </p>
                  )}
                  <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-4">
                    <Button size="sm" variant="outline" onClick={() => router.push(`/chat?insightId=${insight.id}`)}>
                      <MessageSquareText aria-hidden /> Conversar com a IA
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => generateProposal(insight.id)} loading={loading === insight.id}>
                      {loading !== insight.id && <SlidersHorizontal aria-hidden />} Gerar proposta
                    </Button>
                    {insight.proposalCount > 0 && (
                      <Button size="sm" variant="ghost" onClick={() => router.push(`/optimizations?insightId=${insight.id}`)}>
                        Ver {insight.proposalCount} proposta(s)
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

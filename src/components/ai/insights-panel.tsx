"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type InsightView = {
  id: string;
  type: string;
  severity: string;
  title: string;
  description: string;
  evidenceJson: unknown;
  recommendationJson: unknown;
  createdAt: string;
};

const severityStyle: Record<string, string> = {
  LOW: "bg-muted text-muted-foreground",
  MEDIUM: "bg-warning/15 text-warning",
  HIGH: "bg-destructive/15 text-destructive",
  CRITICAL: "bg-destructive/25 text-destructive",
};

const typeLabel: Record<string, string> = {
  HIGH_CPL: "CPL elevado",
  LOW_CTR: "CTR baixo",
  CREATIVE_FATIGUE: "Fadiga de criativo",
  BUDGET_OPPORTUNITY: "Oportunidade de orçamento",
  GEO_MISMATCH: "Segmentação geográfica",
};

export function InsightsPanel({
  initialInsights,
  sourceLabel,
  isDemo,
}: {
  initialInsights: InsightView[];
  sourceLabel: string;
  isDemo: boolean;
}) {
  const router = useRouter();
  const [insights, setInsights] = useState(initialInsights);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function analyze() {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/ai/analyze", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Falha na análise");
      setMessage(
        `${payload.summary} ${payload.mode === "llm" ? "Explicações refinadas pelo modelo." : "Análise determinística (modelo não configurado)."} ${payload.saved} insight(s) salvos.`,
      );
      setInsights((await (await fetch("/api/ai/insights")).json()).insights);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível analisar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Insights da IA</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Diagnósticos calculados a partir das métricas disponíveis · {sourceLabel}
          </p>
        </div>
        <Button onClick={analyze} disabled={loading}>
          {loading ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
          {loading ? "Analisando..." : "Analisar campanhas"}
        </Button>
      </header>

      {isDemo && (
        <div className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          <strong className="font-semibold">DEMONSTRAÇÃO:</strong> a IA está lendo dados fictícios
          gerados localmente. Nenhuma conta da Meta foi conectada.
        </div>
      )}

      {message && <p className="rounded-lg bg-accent px-4 py-3 text-sm">{message}</p>}
      {error && <p className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}

      {insights.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <Bot className="size-8 text-muted-foreground" />
          <p className="mt-4 font-medium">Nenhum insight salvo ainda</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Clique em “Analisar campanhas” para gerar o primeiro diagnóstico.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {insights.map((insight) => {
            const recommendation =
              insight.recommendationJson && typeof insight.recommendationJson === "object"
                ? String((insight.recommendationJson as { text?: string }).text ?? "")
                : "";
            const evidence = insight.evidenceJson && typeof insight.evidenceJson === "object"
              ? insight.evidenceJson as Record<string, unknown>
              : {};

            return (
              <article key={insight.id} className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", severityStyle[insight.severity] ?? severityStyle.LOW)}>
                    {insight.severity}
                  </span>
                  <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
                    {typeLabel[insight.type] ?? insight.type}
                  </span>
                </div>
                <h2 className="mt-3 font-semibold">{insight.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{insight.description}</p>
                <dl className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-muted/60 p-3 text-xs">
                  {Object.entries(evidence).slice(0, 6).map(([key, value]) => (
                    <div key={key}>
                      <dt className="text-muted-foreground">{key}</dt>
                      <dd className="font-medium tabular-nums">{String(value)}</dd>
                    </div>
                  ))}
                </dl>
                {recommendation && (
                  <p className="mt-4 flex gap-2 text-sm">
                    <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{recommendation}</span>
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      <p className="pb-4 text-xs text-muted-foreground">
        A IA apenas recomenda. Nenhuma alteração em campanhas é executada sem revisão e aprovação
        humana (Etapa 7).
      </p>
    </div>
  );
}

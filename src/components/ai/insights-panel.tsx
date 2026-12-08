import { Bot, CheckCircle2, ClipboardList, GitBranch, Lightbulb, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

export type InsightView = {
  id: string;
  type: string;
  severity: string;
  title: string;
  description: string;
  evidenceJson: unknown;
  recommendationJson: unknown;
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

export function InsightsPanel({ insights, isDemo, mode }: { insights: InsightView[]; isDemo: boolean; mode: "llm" | "rules" }) {
  const high = insights.filter((item) => item.severity === "HIGH" || item.severity === "CRITICAL").length;

  return (
    <div className="flex flex-col gap-6">
      {isDemo && (
        <Alert variant="warning" title="DEMONSTRAÇÃO">
          A IA está lendo dados fictícios gerados localmente. Nenhuma conta da Meta foi conectada.
        </Alert>
      )}
      <Alert variant="info">
        {mode === "llm"
          ? "Explicações refinadas por modelo de linguagem, com validação dos números de evidência."
          : "Modo determinístico: regras explícitas sobre as métricas, sem modelo de linguagem configurado."}
      </Alert>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Insights salvos", value: insights.length },
          { label: "Alta severidade", value: high },
          { label: "Modo de análise", value: mode === "llm" ? "LLM" : "Regras" },
        ].map((item, index) => (
          <Card key={item.label} className="atm-stagger p-4" style={{ "--stagger-index": index } as React.CSSProperties}>
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{item.value}</p>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
        {chain.map((step, index) => (
          <span key={step.label} className="flex items-center gap-2">
            {index > 0 && <span aria-hidden className="text-border-strong">→</span>}
            <step.icon aria-hidden className="size-3.5 text-primary" />
            {step.label}
          </span>
        ))}
      </div>

      {insights.length === 0 ? (
        <EmptyState
          icon={Bot}
          title="Nenhum insight salvo ainda"
          description="Clique em “Analisar campanhas” para gerar o primeiro diagnóstico a partir das métricas."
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
              <Card key={insight.id} className={cn("atm-stagger", "flex flex-col")} style={{ "--stagger-index": index } as React.CSSProperties}>
                <CardHeader>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={severityVariant[insight.severity as keyof typeof severityVariant] ?? "default"}>{insight.severity}</Badge>
                    <Badge variant="outline">{typeLabel[insight.type] ?? insight.type}</Badge>
                  </div>
                  <CardTitle className="mt-2">{insight.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-4">
                  <p className="text-sm leading-relaxed text-muted-foreground">{insight.description}</p>
                  <dl className="grid grid-cols-2 gap-2 rounded-sm bg-muted/60 p-3 text-xs">
                    {Object.entries(evidence).slice(0, 6).map(([key, value]) => (
                      <div key={key} className="min-w-0">
                        <dt className="truncate text-muted-foreground" title={key}>{key}</dt>
                        <dd className="truncate font-medium tabular-nums" title={String(value)}>{String(value)}</dd>
                      </div>
                    ))}
                  </dl>
                  {recommendation && (
                    <p className="mt-auto flex gap-2 border-t border-border pt-4 text-sm">
                      <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{recommendation}</span>
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

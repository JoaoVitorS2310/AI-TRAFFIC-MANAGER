"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, CircleSlash, Play, RotateCcw, ShieldCheck, Sparkles, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill, metaStatusTone } from "@/components/ui/status-pill";
import { formatCents, formatNumber } from "@/lib/format";

export type ProposalView = {
  id: string;
  actionType: string;
  status: string;
  targetMetaId: string;
  reason: string;
  expectedImpact: string | null;
  currentValueJson: unknown;
  proposedValueJson: unknown;
  limitsCheckJson: unknown;
  failureReason: string | null;
  decidedByName: string | null;
  appliedByName: string | null;
};

const actionLabels: Record<string, string> = {
  SET_BUDGET: "Ajustar orçamento",
  PAUSE_AD: "Pausar anúncio",
  ACTIVATE_AD: "Ativar anúncio",
  SET_ADSET_BUDGET: "Ajustar orçamento do conjunto",
  UPDATE_TARGETING: "Alterar segmentação",
  TEST_CREATIVE: "Testar novo criativo",
  REALLOCATE_BUDGET: "Redistribuir investimento",
};

const statusLabels: Record<string, string> = {
  PENDING: "Aguardando você",
  APPROVED: "Aprovada",
  APPLIED: "Aplicada",
  REJECTED: "Rejeitada",
  FAILED: "Falhou",
};

const fieldLabels: Record<string, string> = {
  bestAd: "Melhor anúncio",
  worstAd: "Pior anúncio",
  bestCplCents: "Melhor custo por conversa",
  worstCplCents: "Pior custo por conversa",
  budgetCents: "Orçamento",
  dailyBudgetCents: "Orçamento diário",
  amountCents: "Valor",
  status: "Situação",
};

/** Valores técnicos das propostas em linguagem de cliente, sem chaves cruas. */
function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value !== "object") return String(value);
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([key, item]) => key !== "executable" && key !== "demo" && item !== null && item !== undefined)
    .map(([key, item]) => {
      const label = fieldLabels[key] ?? key;
      if (key.endsWith("Cents") && typeof item === "number") return `${label}: ${formatCents(item)}`;
      if (typeof item === "number") return `${label}: ${formatNumber(item)}`;
      return `${label}: ${String(item)}`;
    });
  return entries.join(" · ") || "—";
}

export function ProposalsPanel({
  proposals,
  canApprove,
  executionEnabled,
  insight,
}: {
  proposals: ProposalView[];
  canApprove: boolean;
  executionEnabled: boolean;
  insight?: { id: string; title: string } | null;
}) {
  const router = useRouter();
  const [items, setItems] = useState(proposals);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function refresh() {
    const response = await fetch(`/api/optimizations${insight ? `?insightId=${insight.id}` : ""}`);
    if (response.ok) setItems((await response.json()).proposals);
    router.refresh();
  }

  async function call(id: string, action: string, body?: unknown) {
    setLoadingId(id);
    setMessage(null);
    try {
      const response = await fetch(`/api/optimizations/${id}/${action}`, {
        method: "POST",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Falha na operação");
      setMessage(`Operação concluída: ${payload.status ?? "atualizado"}.`);
      await refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível concluir.");
    } finally {
      setLoadingId(null);
    }
  }

  async function generate() {
    setLoadingId("generate");
    setMessage(null);
    try {
      const response = await fetch("/api/optimizations/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ insightId: insight?.id }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Falha ao gerar propostas");
      setMessage(payload.reason ?? `${payload.created} nova(s) proposta(s) gerada(s).`);
      await refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível gerar propostas.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6" aria-busy={loadingId !== null}>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Pendentes", value: items.filter((item) => item.status === "PENDING").length, tone: "bg-warning" },
          { label: "Aprovadas", value: items.filter((item) => item.status === "APPROVED" || item.status === "APPLIED").length, tone: "bg-success" },
          { label: "Rejeitadas", value: items.filter((item) => item.status === "REJECTED").length, tone: "bg-destructive" },
        ].map((item, index) => (
          <div key={item.label} className="atm-surface atm-lift flex items-center gap-3 rounded-xl border border-border p-4" style={{ "--stagger-index": index } as React.CSSProperties}>
            <span aria-hidden className={`size-2 shrink-0 rounded-full ${item.tone}`} />
            <span>
              <span className="block text-sm text-muted-foreground">{item.label}</span>
              <span className="mt-0.5 block text-xl font-semibold tabular-nums">{item.value}</span>
            </span>
          </div>
        ))}
      </div>
      {message && <Alert variant="info" role="status">{message}</Alert>}
      {insight && (
        <Alert variant="info" title={`Propostas do insight: ${insight.title}`}>
          Gerar propostas a partir deste diagnóstico mantém o vínculo com a análise original.
        </Alert>
      )}
      <Alert variant={executionEnabled ? "warning" : "info"} title={executionEnabled ? "Execução habilitada" : "Execução desabilitada"}>
        {executionEnabled
          ? "Ainda exige aprovação e permissão ads_management. Nenhuma alteração acontece sem sua confirmação."
          : "O Shark Flow não altera nada na Meta por conta própria. Você revisa e aprova, e mesmo depois da aprovação a escrita automática continua desligada nesta instalação."}
      </Alert>

      {items.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="Nenhuma proposta ainda"
          description="Gere propostas a partir dos insights salvos ou aguarde uma nova análise."
          action={
            canApprove ? (
              <Button onClick={generate} loading={loadingId === "generate"}>Gerar propostas</Button>
            ) : (
              <Button variant="outline" asChild>
                <a href="/ai">Ver insights da IA</a>
              </Button>
            )
          }
        />
      ) : (
        <>
          {canApprove && (
            <div className="flex justify-end">
              <Button variant="outline" onClick={generate} loading={loadingId === "generate"}>
                {loadingId !== "generate" && <Sparkles aria-hidden />}
                Gerar propostas dos insights
              </Button>
            </div>
          )}
          <div className="flex flex-col gap-4">
            {items.map((proposal, index) => {
              const demo = proposal.reason.startsWith("[DEMONSTRAÇÃO]");
              return (
                <Card key={proposal.id} className="atm-stagger atm-surface relative overflow-hidden transition-shadow duration-200 " style={{ "--stagger-index": Math.min(index, 6) } as React.CSSProperties}>
                  <span aria-hidden className={`absolute inset-x-0 top-0 h-0.5 ${
                    proposal.status === "APPLIED" ? "bg-success"
                      : proposal.status === "REJECTED" ? "bg-destructive"
                        : proposal.status === "APPROVED" ? "bg-primary"
                          : "bg-warning"
                  }`} />
                  <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                        <SlidersHorizontal aria-hidden className="size-4" />
                      </span>
                      <div>
                        <CardTitle>{actionLabels[proposal.actionType] ?? proposal.actionType}</CardTitle>
                        <p className="mt-1 text-sm text-muted-foreground">Onde: {proposal.targetMetaId.replace(/^demo:/i, "").replaceAll(" · ", " — ")}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <StatusPill label={statusLabels[proposal.status] ?? proposal.status} tone={metaStatusTone(proposal.status)} />
                      {demo && <StatusPill label="Demonstração" tone="warning" />}
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <p className="text-base leading-relaxed text-muted-foreground">{proposal.reason.replace(/^\[DEMONSTRAÇÃO\]\s*/i, "")}</p>
                    {proposal.expectedImpact && <p className="text-sm">{proposal.expectedImpact}</p>}

                    <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                      <div className="rounded-lg border border-border bg-muted/50 p-4">
                        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                          <span aria-hidden className="size-1.5 rounded-full bg-muted-foreground" /> Antes
                        </p>
                        <p className="mt-2 text-sm font-semibold tabular-nums">{formatValue(proposal.currentValueJson)}</p>
                      </div>
                      <span className="mx-auto flex size-8 items-center justify-center rounded-full border border-primary/30 bg-primary-soft text-primary">
                        <ArrowRight aria-hidden className="size-4 rotate-90 sm:rotate-0" />
                      </span>
                      <div className="rounded-lg border border-primary/30 bg-primary-soft p-4">
                        <p className="flex items-center gap-2 text-sm font-medium text-primary">
                          <span aria-hidden className="size-1.5 rounded-full bg-primary" /> Depois
                        </p>
                        <p className="mt-2 text-sm font-semibold tabular-nums">{formatValue(proposal.proposedValueJson)}</p>
                      </div>
                    </div>

                    {proposal.failureReason && <Alert variant="destructive">{proposal.failureReason}</Alert>}
                    <p className="text-xs text-muted-foreground">
                      {proposal.decidedByName ? `Decidido por ${proposal.decidedByName}. ` : ""}
                      {proposal.appliedByName ? `Executado por ${proposal.appliedByName}.` : ""}
                    </p>

                    {canApprove && (
                      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                        {proposal.status === "PENDING" && (
                          <>
                            <Button size="sm" onClick={() => call(proposal.id, "decide", { decision: "APPROVE" })} loading={loadingId === proposal.id}>
                              {loadingId !== proposal.id && <Check aria-hidden />} Aprovar
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => call(proposal.id, "decide", { decision: "REJECT" })} disabled={loadingId === proposal.id}>
                              <CircleSlash aria-hidden /> Rejeitar
                            </Button>
                          </>
                        )}
                        {proposal.status === "APPROVED" && (
                          <Button size="sm" onClick={() => call(proposal.id, "apply")} loading={loadingId === proposal.id}>
                            {loadingId !== proposal.id && <Play aria-hidden />} Aplicar
                          </Button>
                        )}
                        {proposal.status === "APPLIED" && (
                          <Button size="sm" variant="outline" onClick={() => call(proposal.id, "rollback")} disabled={loadingId === proposal.id}>
                            <RotateCcw aria-hidden /> Desfazer
                          </Button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck aria-hidden className="size-4 text-primary" />
        Cada decisão é registrada com o responsável, antes/depois e resultado.
      </p>
    </div>
  );
}

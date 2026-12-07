"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleSlash, Loader2, Play, RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
  createdAt: string;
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

const statusStyles: Record<string, string> = {
  PENDING: "bg-warning/15 text-warning",
  APPROVED: "bg-accent text-accent-foreground",
  REJECTED: "bg-muted text-muted-foreground",
  APPLIED: "bg-success/15 text-success",
  FAILED: "bg-destructive/15 text-destructive",
  ROLLED_BACK: "bg-muted text-muted-foreground",
};

function formatValue(value: unknown) {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => `${key}: ${String(item)}`)
      .join(" · ");
  }
  return String(value);
}

export function ProposalsPanel({
  proposals,
  canApprove,
  executionEnabled,
}: {
  proposals: ProposalView[];
  canApprove: boolean;
  executionEnabled: boolean;
}) {
  const router = useRouter();
  const [items, setItems] = useState(proposals);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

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
      const refreshed = await (await fetch("/api/optimizations")).json();
      setItems(refreshed.proposals);
      router.refresh();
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
      const response = await fetch("/api/optimizations/generate", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Falha ao gerar propostas");
      setMessage(payload.reason ?? `${payload.created} nova(s) proposta(s) gerada(s).`);
      const refreshed = await (await fetch("/api/optimizations")).json();
      setItems(refreshed.proposals);
      router.refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível gerar propostas.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Otimizações</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Toda alteração exige aprovação explícita e é registrada no histórico.
          </p>
        </div>
        {canApprove && (
          <Button onClick={generate} disabled={loadingId === "generate"}>
            {loadingId === "generate" ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            Gerar propostas dos insights
          </Button>
        )}
      </header>

      <div
        className={cn(
          "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm",
          executionEnabled
            ? "border-warning/40 bg-warning/10"
            : "border-border bg-card",
        )}
      >
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          {executionEnabled
            ? "Execução habilitada por configuração, mas ainda exige aprovação e permissão ads_management."
            : "Execução automática DESABILITADA (OPTIMIZATION_EXECUTION_ENABLED=false). Você pode revisar e aprovar propostas, mas nenhuma chamada de escrita será feita à Meta."}
        </p>
      </div>

      {message && <p className="rounded-lg bg-accent px-4 py-3 text-sm">{message}</p>}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <p className="font-medium">Nenhuma proposta ainda</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Gere propostas a partir dos insights ou aguarde uma nova análise.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((proposal) => (
            <article key={proposal.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{actionLabels[proposal.actionType] ?? proposal.actionType}</span>
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", statusStyles[proposal.status] ?? statusStyles.PENDING)}>
                    {proposal.status}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">Alvo: {proposal.targetMetaId}</span>
              </div>

              <p className="mt-3 text-sm leading-relaxed">{proposal.reason}</p>
              {proposal.expectedImpact && (
                <p className="mt-2 text-sm text-muted-foreground">{proposal.expectedImpact}</p>
              )}

              <dl className="mt-4 grid gap-3 rounded-lg bg-muted/60 p-3 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Valor atual</dt>
                  <dd className="mt-1 font-medium">{formatValue(proposal.currentValueJson)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Valor proposto</dt>
                  <dd className="mt-1 font-medium">{formatValue(proposal.proposedValueJson)}</dd>
                </div>
              </dl>

              {proposal.failureReason && (
                <p className="mt-3 text-sm text-destructive">{proposal.failureReason}</p>
              )}
              <p className="mt-3 text-xs text-muted-foreground">
                {proposal.decidedByName ? `Aprovado/rejeitado por ${proposal.decidedByName}. ` : ""}
                {proposal.appliedByName ? `Executado por ${proposal.appliedByName}.` : ""}
              </p>

              {canApprove && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {proposal.status === "PENDING" && (
                    <>
                      <Button size="sm" onClick={() => call(proposal.id, "decide", { decision: "APPROVE" })} disabled={loadingId === proposal.id}>
                        <Check className="size-4" /> Aprovar
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => call(proposal.id, "decide", { decision: "REJECT" })} disabled={loadingId === proposal.id}>
                        <CircleSlash className="size-4" /> Rejeitar
                      </Button>
                    </>
                  )}
                  {proposal.status === "APPROVED" && (
                    <Button size="sm" onClick={() => call(proposal.id, "apply")} disabled={loadingId === proposal.id}>
                      <Play className="size-4" /> Aplicar
                    </Button>
                  )}
                  {proposal.status === "APPLIED" && (
                    <Button size="sm" variant="outline" onClick={() => call(proposal.id, "rollback")} disabled={loadingId === proposal.id}>
                      <RotateCcw className="size-4" /> Desfazer
                    </Button>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

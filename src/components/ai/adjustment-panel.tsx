"use client";

import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole, Search, ShieldCheck, SlidersHorizontal } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill, metaStatusTone } from "@/components/ui/status-pill";

const statusLabels: Record<string, string> = {
  PENDING: "Aguardando você",
  PENDENTE: "Aguardando você",
  APPROVED: "Aprovada",
  APPLIED: "Aplicada",
  REJECTED: "Rejeitada",
  FAILED: "Falhou",
};
import { asArray, asRecord, display, pick, requestJson, type JsonRecord } from "@/components/lib/client-api";

type Proposal = {
  id: string;
  actionType: string;
  status: string;
  reason: string;
  current: unknown;
  proposed: unknown;
  raw: JsonRecord;
};

const actionLabels: Record<string, string> = {
  SET_BUDGET: "Ajustar orçamento",
  SET_ADSET_BUDGET: "Ajustar orçamento do conjunto",
  PAUSE_AD: "Pausar anúncio",
  ACTIVATE_AD: "Ativar anúncio",
  UPDATE_TARGETING: "Alterar segmentação",
  TEST_CREATIVE: "Testar novo criativo",
  REALLOCATE_BUDGET: "Redistribuir investimento",
};

function asProposal(value: unknown): Proposal | null {
  const raw = asRecord(value);
  const id = pick(raw, ["id"]);
  if (id === null) return null;
  const actionType = pick(raw, ["actionType"]);
  return {
    id: String(id),
    actionType: actionType ? String(actionType) : "AJUSTE",
    status: String(pick(raw, ["status"]) ?? "PENDENTE"),
    reason: String(pick(raw, ["reason"]) ?? ""),
    current: pick(raw, ["currentValueJson"]),
    proposed: pick(raw, ["proposedValueJson"]),
    raw,
  };
}

function firstNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const cleaned = value.replace(/[^\d,.-]/g, "").replace(",", ".");
    const number = Number(cleaned);
    return Number.isFinite(number) ? number : null;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const number = firstNumber(item);
      if (number !== null) return number;
    }
    return null;
  }
  const record = asRecord(value);
  for (const item of Object.values(record)) {
    const number = firstNumber(item);
    if (number !== null) return number;
  }
  return null;
}

function riskOf(proposal: Proposal, query: string): { increase: boolean; deletion: boolean } {
  const before = firstNumber(proposal.current);
  const after = firstNumber(proposal.proposed);
  const deltaIncrease = before !== null && after !== null && before > 0 && (after - before) / before > 0.2;
  const percent = query.match(/(?:aument|elev|subir|suba)[^\d]{0,24}(\d+(?:[.,]\d+)?)\s*%/i);
  const textIncrease = percent ? Number(percent[1].replace(",", ".")) > 20 : false;
  const deletion =
    /exclu|remov|delet|apag/i.test(query) || /DELETE|REMOVE|EXCLUDE/i.test(proposal.actionType);
  return { increase: deltaIncrease || textIncrease, deletion };
}

const topics = [
  { pattern: /or[çc]amento|budget|investimento|valor/i, actions: /BUDGET/i },
  { pattern: /paus|ativ/i, actions: /PAUSE|ACTIVATE/i },
  { pattern: /segmenta|p[úu]blico|target|interesse/i, actions: /TARGETING/i },
  { pattern: /criativ|v[íi]deo|teste/i, actions: /CREATIVE/i },
  { pattern: /exclu|remov|delet|apag/i, actions: /DELETE|REMOVE|EXCLUDE/i },
];

export function AdjustmentPanel() {
  const queryId = useId();
  const confirmId = useId();
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [confirmFor, setConfirmFor] = useState<string | null>(null);
  const [phrase, setPhrase] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await requestJson("/api/optimizations");
    if (!result.ok) {
      setError(result.error ?? "Não foi possível carregar as propostas.");
    } else {
      setProposals(
        asArray(pick(result.data, ["proposals", "items"]))
          .map(asProposal)
          .filter((item): item is Proposal => item !== null),
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    if (!query) return proposals.slice(0, 3);
    return proposals
      .filter((proposal) =>
        topics.some(
          (topic) => topic.pattern.test(query) && topic.actions.test(proposal.actionType),
        ),
      )
      .slice(0, 3);
  }, [proposals, query]);

  function submitQuery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(text.trim());
    setUnlocked([]);
    setConfirmFor(null);
    setPhrase("");
  }

  function unlock(id: string) {
    if (phrase.trim() !== "CONFIRMO") return;
    setUnlocked((current) => [...current, id]);
    setConfirmFor(null);
    setPhrase("");
  }

  return (
    <div className="flex flex-col gap-6">
      <Alert variant="info" title="Somente prévia">
        Esta tela usa propostas já salvas para mostrar antes e depois. <strong>Nada é executado aqui.</strong> A decisão e a aplicação acontecem em Aprovações.
      </Alert>

      {error && <Alert variant="destructive" role="alert">{error}</Alert>}

      <Card className="atm-surface overflow-hidden">
        <CardHeader>
          <CardTitle>O que você quer ajustar?</CardTitle>
          <CardDescription>Escreva em linguagem simples, como você falaria com a equipe.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitQuery} className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex w-full flex-col gap-2">
              <Label htmlFor={queryId}>Pedido em linguagem natural</Label>
              <Input
                id={queryId}
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Ex.: aumenta o orçamento"
                maxLength={200}
              />
            </div>
            <Button type="submit" disabled={!text.trim()}>
              <Search aria-hidden /> Mostrar prévia
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <div aria-busy="true" className="flex flex-col gap-4">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      ) : proposals.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="Nenhuma proposta para prévia"
          description="Quando houver propostas de otimização salvas, você poderá comparar antes e depois aqui."
          action={
            <Button asChild variant="outline">
              <Link href="/optimizations" transitionTypes={["nav-forward"]}>
                Abrir Aprovações
              </Link>
            </Button>
          }
        />
      ) : query && visible.length === 0 ? (
        <Alert variant="warning" role="alert" title="Sem proposta correspondente">
          Não encontramos proposta salva para esse pedido. Veja todas as propostas em Aprovações.
        </Alert>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {query ? "Prévia das propostas que combinam com o pedido." : "Prévia das propostas mais recentes."}
            </p>
            <Button asChild variant="link" size="sm" className="px-0">
              <Link href="/optimizations" transitionTypes={["nav-forward"]}>
                Ver todas em Aprovações <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>

          {visible.map((proposal) => {
            const risk = riskOf(proposal, query);
            const locked = (risk.increase || risk.deletion) && !unlocked.includes(proposal.id);
            return (
              <Card key={proposal.id} className="atm-surface overflow-hidden">
                <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle>{actionLabels[proposal.actionType] ?? proposal.actionType}</CardTitle>
                    <CardDescription>{proposal.reason || "Sem descrição registrada."}</CardDescription>
                  </div>
                  <StatusPill label={statusLabels[proposal.status] ?? proposal.status} tone={metaStatusTone(proposal.status)} />
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className={`grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center ${locked ? "blur-[6px]" : ""}`} aria-hidden={locked}>
                    <div className="rounded-lg border border-border bg-muted/50 p-4">
                      <p className="text-sm font-medium text-muted-foreground">Antes</p>
                      <p className="mt-2 text-base font-semibold tabular-nums">{display(proposal.current)}</p>
                    </div>
                    <span className="mx-auto flex size-8 items-center justify-center rounded-full border border-primary/30 bg-primary-soft text-primary">
                      <ArrowRight aria-hidden className="size-4 rotate-90 sm:rotate-0" />
                    </span>
                    <div className="rounded-lg border border-primary/30 bg-primary-soft p-4">
                      <p className="text-sm font-medium text-primary">Depois</p>
                      <p className="mt-2 text-base font-semibold tabular-nums">{display(proposal.proposed)}</p>
                    </div>
                  </div>

                  {locked && (
                    <div className="flex flex-col gap-3 rounded-xl border border-warning/30 bg-warning-soft p-5">
                      <p className="flex items-start gap-2 text-sm font-semibold">
                        <LockKeyhole aria-hidden className="mt-0.5 size-4 shrink-0" />
                        {risk.deletion
                          ? "Exclusão exige confirmação reforçada."
                          : "Aumento acima de 20% exige confirmação reforçada."}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        A prévia fica protegida até você digitar CONFIRMO. Nenhuma alteração é executada aqui.
                      </p>
                      {confirmFor === proposal.id ? (
                        <div className="flex flex-col gap-2">
                          <Label htmlFor={`${confirmId}-${proposal.id}`}>Digite exatamente &quot;CONFIRMO&quot;</Label>
                          <Input
                            id={`${confirmId}-${proposal.id}`}
                            value={phrase}
                            onChange={(event) => setPhrase(event.target.value)}
                            autoComplete="off"
                            maxLength={20}
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => unlock(proposal.id)}
                            disabled={phrase.trim() !== "CONFIRMO"}
                          >
                            Liberar prévia
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => { setConfirmFor(proposal.id); setPhrase(""); }}
                        >
                          Liberar prévia com confirmação
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck aria-hidden className="size-4 text-primary" />
            Prévia baseada em propostas existentes. A aplicação depende de decisão em Aprovações.
          </p>
        </div>
      )}
    </div>
  );
}

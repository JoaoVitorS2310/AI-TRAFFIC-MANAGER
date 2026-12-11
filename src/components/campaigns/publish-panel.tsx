"use client";

import { useCallback, useEffect, useId, useState } from "react";
import Link from "next/link";
import { Check, ClipboardList, Send, ShieldCheck } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill, metaStatusTone } from "@/components/ui/status-pill";
import {
  asArray,
  asId,
  asRecord,
  dateLabel,
  display,
  flattenRows,
  pick,
  requestJson,
  type JsonRecord,
} from "@/components/lib/client-api";

type Action = "approve" | "publish" | "activate" | "reject" | "cancel";

const ACTIONS: Record<Action, { label: string; confirmLabel: string; phrase: string | null }> = {
  approve: { label: "Aprovar", confirmLabel: "Confirmar aprovação", phrase: "APROVO" },
  publish: { label: "Publicar", confirmLabel: "Confirmar publicação", phrase: "PUBLICAR" },
  activate: { label: "Ativar", confirmLabel: "Confirmar ativação", phrase: "ATIVAR" },
  reject: { label: "Rejeitar", confirmLabel: "Confirmar rejeição", phrase: null },
  cancel: { label: "Cancelar", confirmLabel: "Confirmar cancelamento", phrase: null },
};

const statusLabels: Record<string, string> = {
  DRAFT: "Rascunho",
  APPROVED: "Aprovado",
  PUBLISHED_PAUSED: "Publicado (pausado)",
  PUBLISHING: "Publicando...",
  ACTIVATING: "Ativando...",
  ACTIVATED: "Ativo",
  REJECTED: "Rejeitado",
  CANCELED: "Cancelado",
  CANCELLED: "Cancelado",
  PAUSED: "Pausado",
  PUBLISHED: "Publicado",
  ACTIVE: "Ativo",
};

function statusOf(plan: JsonRecord): string {
  const status = pick(plan, ["status", "state"]);
  return status ? String(status).toLocaleUpperCase("pt-BR") : "DRAFT";
}

function statusLabel(status: string): string {
  return statusLabels[status] ?? status;
}

function planTitle(plan: JsonRecord): string {
  const direct = pick(plan, ["title", "name"]);
  if (direct !== null) return display(direct);
  const answers = asRecord(pick(plan, ["answersJson", "answers"]));
  const parts = [pick(answers, ["niche"]), pick(answers, ["objective"]), pick(answers, ["city"])]
    .filter((value) => value !== null)
    .map(display);
  return parts.length > 0 ? parts.join(" · ") : "Plano de campanha";
}

function actionsFor(status: string): Action[] {
  if (["REJECTED", "CANCELLED", "CANCELED"].includes(status)) return [];
  if (status === "ACTIVATED" || status === "ACTIVE") return ["cancel"];
  if (["PUBLISHING", "ACTIVATING"].includes(status)) return [];
  if (["PUBLISHED_PAUSED", "PUBLISHED", "PAUSED"].includes(status)) return ["activate", "cancel"];
  if (status === "APPROVED") return ["publish", "reject", "cancel"];
  return ["approve", "reject", "cancel"];
}

export function PublishPanel() {
  const phraseId = useId();
  const [plans, setPlans] = useState<JsonRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<JsonRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [phrase, setPhrase] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await requestJson("/api/campaign-plans");
    if (!result.ok) {
      setError(result.error ?? "Não foi possível carregar os planos.");
      setPlans([]);
    } else {
      setPlans(asArray(pick(result.data, ["plans", "items", "results"])).map(asRecord));
    }
    setLoading(false);
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    setDetailError(null);
    const result = await requestJson(`/api/campaign-plans/${encodeURIComponent(id)}`);
    if (!result.ok) {
      setDetailError(result.error ?? "Não foi possível abrir este plano.");
      setDetail(null);
    } else {
      setDetail(asRecord(pick(result.data, ["plan", "campaignPlan"]) ?? result.data));
    }
    setDetailLoading(false);
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  function select(id: string) {
    setSelectedId(id);
    setDetail(null);
    setDetailError(null);
    setAction(null);
    setPhrase("");
    setActionError(null);
    setBlocked(null);
    setMessage(null);
    void loadDetail(id);
  }

  function openAction(next: Action) {
    setAction(next);
    setPhrase("");
    setActionError(null);
    setBlocked(null);
    setMessage(null);
  }

  async function submitAction() {
    if (!selectedId || !action || pending) return;
    const config = ACTIONS[action];
    if (config.phrase && phrase.trim() !== config.phrase) return;

    setPending(true);
    setActionError(null);
    setBlocked(null);
    setMessage(null);

    const result = await requestJson(`/api/campaign-plans/${encodeURIComponent(selectedId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        config.phrase
          ? { action, confirmPhrase: phrase.trim() }
          : { action },
      ),
    });

    if (!result.ok) {
      if (result.blocked) {
        setBlocked(result.error ?? "Esta ação está bloqueada pelas configurações da conta.");
      } else {
        setActionError(result.error ?? "Não foi possível concluir a ação.");
      }
    } else {
      const updated = asRecord(pick(result.data, ["plan", "campaignPlan"]));
      if (Object.keys(updated).length > 0) {
        setPlans((current) =>
          current.map((item) => (asId(pick(item, ["id"])) === selectedId ? updated : item)),
        );
        setDetail(updated);
      } else {
        await loadPlans();
        await loadDetail(selectedId);
      }
      setMessage(`${config.label}: solicitação registrada.`);
      setAction(null);
      setPhrase("");
    }
    setPending(false);
  }

  const selectedRow = plans.find((item) => asId(pick(item, ["id"])) === selectedId) ?? null;
  const plan = detail ?? selectedRow;
  const status = plan ? statusOf(plan) : "";
  const available = actionsFor(status);
  const rows = plan ? flattenRows(plan) : [];

  return (
    <div className="flex flex-col gap-6">
      <Alert variant="info" title="Confirmação obrigatória">
        Nenhuma campanha é publicada ou ativada sem que você digite a frase pedida. Aprovar, publicar e ativar são passos separados.
      </Alert>

      {blocked && (
        <Alert variant="destructive" role="alert" title="Ação bloqueada">
          <p>{blocked}</p>
          <p className="mt-1">Revise as configurações da conta antes de tentar novamente.</p>
          <Button asChild variant="outline" size="sm" className="mt-3">
            <Link href="/settings" transitionTypes={["nav-forward"]}>
              Abrir configurações
            </Link>
          </Button>
        </Alert>
      )}

      {error && <Alert variant="destructive" role="alert">{error}</Alert>}
      {message && <Alert variant="success" role="status">{message}</Alert>}

      {loading ? (
        <div aria-busy="true" className="flex flex-col gap-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      ) : plans.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Nenhum plano salvo ainda"
          description="Crie uma campanha guiada pela IA. O plano ficará disponível aqui para revisão e publicação."
          action={
            <Button asChild>
              <Link href="/campanha/nova" transitionTypes={["nav-forward"]}>
                Criar campanha
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          <Card className="atm-surface overflow-hidden">
            <CardHeader>
              <CardTitle>Planos salvos</CardTitle>
              <CardDescription>Escolha um plano para ver a prévia e os próximos passos.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {plans.map((item, index) => {
                const id = asId(pick(item, ["id"]));
                if (!id) return null;
                const active = id === selectedId;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => select(id)}
                    aria-pressed={active}
                    className={`flex w-full flex-col gap-2 rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                      active ? "border-primary bg-primary-soft" : "border-border bg-card hover:border-primary/40"
                    }`}
                  >
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold">
                        {planTitle(item)}
                      </span>
                      <StatusPill label={statusLabel(statusOf(item))} tone={metaStatusTone(statusOf(item))} />
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {dateLabel(pick(item, ["createdAt", "updatedAt"])) ?? `Plano ${index + 1}`}
                    </span>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {!plan ? (
            <Card className="atm-surface">
              <CardContent className="flex min-h-64 flex-col items-center justify-center gap-2 text-center">
                <ClipboardList aria-hidden className="size-6 text-primary" />
                <p className="font-semibold">Selecione um plano</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  A prévia e as ações aparecem depois que você escolhe um plano na lista.
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card className="atm-surface overflow-hidden">
              <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <CardTitle>{planTitle(plan)}</CardTitle>
                  <CardDescription>
                    Prévia do plano salvo. Confira antes de qualquer decisão.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill label={statusLabel(status)} tone={metaStatusTone(status)} />
                  {detailLoading && <span className="text-xs text-muted-foreground" aria-busy="true">Atualizando...</span>}
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-6">
                {detailError && <Alert variant="warning" role="alert">{detailError}</Alert>}

                <section aria-labelledby="publish-preview-title" className="flex flex-col gap-3">
                  <h3 id="publish-preview-title" className="text-sm font-semibold">O que foi planejado</h3>
                  {rows.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Este plano ainda não tem detalhes para mostrar.</p>
                  ) : (
                    <dl className="grid gap-3 sm:grid-cols-2">
                      {rows.map((row) => (
                        <div key={row.label} className="rounded-xl border border-border bg-muted/40 p-4">
                          <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {row.label}
                          </dt>
                          <dd className="mt-1 text-sm leading-relaxed text-foreground">{display(row.value)}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </section>

                {available.length === 0 ? (
                  <Alert variant="info" title="Plano encerrado">
                    Este plano foi rejeitado ou cancelado. Crie um novo plano se quiser começar de novo.
                  </Alert>
                ) : (
                  <section aria-label="Ações do plano" className="flex flex-col gap-4 border-t border-border pt-6">
                    <div className="flex flex-wrap gap-2">
                      {available.map((item) => (
                        <Button
                          key={item}
                          type="button"
                          size="sm"
                          variant={item === "reject" || item === "cancel" ? "outline" : "default"}
                          onClick={() => openAction(item)}
                          disabled={pending}
                          aria-expanded={action === item}
                        >
                          {item === "approve" && <Check aria-hidden />}
                          {item === "publish" && <Send aria-hidden />}
                          {ACTIONS[item].label}
                        </Button>
                      ))}
                    </div>

                    {action && (
                      <div className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary-soft p-5">
                        <p className="text-sm font-semibold">
                          Confirme: {ACTIONS[action].label.toLowerCase()}
                        </p>
                        {ACTIONS[action].phrase ? (
                          <>
                            <Label htmlFor={phraseId}>
                              Digite exatamente &quot;{ACTIONS[action].phrase}&quot; para continuar
                            </Label>
                            <Input
                              id={phraseId}
                              value={phrase}
                              onChange={(event) => setPhrase(event.target.value)}
                              autoComplete="off"
                              disabled={pending}
                              aria-invalid={Boolean(actionError)}
                            />
                            <p className="text-xs text-muted-foreground">
                              A frase é a confirmação explícita. Nada acontece sem ela.
                            </p>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => void submitAction()}
                              disabled={pending || phrase.trim() !== ACTIONS[action].phrase}
                            >
                              {ACTIONS[action].confirmLabel}
                            </Button>
                          </>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant={action === "cancel" ? "outline" : "destructive"}
                              onClick={() => void submitAction()}
                              disabled={pending}
                            >
                              {ACTIONS[action].confirmLabel}
                            </Button>
                            <Button type="button" size="sm" variant="ghost" onClick={() => setAction(null)} disabled={pending}>
                              Voltar
                            </Button>
                          </div>
                        )}
                        {actionError && <Alert variant="destructive" role="alert">{actionError}</Alert>}
                      </div>
                    )}
                  </section>
                )}

                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <ShieldCheck aria-hidden className="size-4 text-primary" />
                  Cada decisão é registrada. A confirmação digitada evita publicações por acidente.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

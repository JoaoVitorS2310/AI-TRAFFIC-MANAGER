"use client";

import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, CircleSlash, Film, Info, Upload } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill, metaStatusTone } from "@/components/ui/status-pill";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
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

type Format = "9:16" | "4:5" | "1:1";

const FORMATS: Array<{ id: Format; label: string; hint: string }> = [
  { id: "9:16", label: "9:16", hint: "Tela cheia para Reels e Stories." },
  { id: "4:5", label: "4:5", hint: "Feed do Instagram, mais alto que largo." },
  { id: "1:1", label: "1:1", hint: "Quadrado, útil para feed e carrossel." },
];

type Asset = { id: string; name: string; url: string };

function asAsset(value: unknown): Asset | null {
  const record = asRecord(value);
  const id = asId(pick(record, ["id"]));
  if (!id) return null;
  const url = pick(record, ["url"]);
  return {
    id,
    name: display(pick(record, ["originalName", "fileName", "name"])),
    url: typeof url === "string" && url.trim() ? url : `/api/creatives/${encodeURIComponent(id)}`,
  };
}

export function VideoEditPanel() {
  const formatId = useId();
  const notesId = useId();
  const confirmId = useId();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [assetId, setAssetId] = useState<string | null>(null);
  const [format, setFormat] = useState<Format>("9:16");
  const [notes, setNotes] = useState("");
  const [edit, setEdit] = useState<JsonRecord | null>(null);
  const [generating, setGenerating] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<"approve" | "reject" | null>(null);
  const [phrase, setPhrase] = useState("");

  const loadAssets = useCallback(async () => {
    setLoadingAssets(true);
    setListError(null);
    const result = await requestJson("/api/creatives");
    if (!result.ok) {
      setListError(result.error ?? "Não foi possível listar seus vídeos.");
      setAssets([]);
    } else {
      const found = asArray(pick(result.data, ["assets", "creatives", "items", "results"]))
        .map(asAsset)
        .filter((item): item is Asset => item !== null);
      setAssets(found);
      if (found.length > 0) setAssetId((current) => current ?? found[0].id);
    }
    setLoadingAssets(false);
  }, []);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!assetId || generating) return;
    setGenerating(true);
    setError(null);
    setMessage(null);
    setEdit(null);
    setConfirmAction(null);
    setPhrase("");

    const result = await requestJson("/api/creative-edits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        assetId,
        format,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      }),
    });

    if (!result.ok) {
      setError(result.error ?? "Não foi possível gerar o plano de edição.");
    } else {
      setEdit(asRecord(pick(result.data, ["edit"]) ?? result.data));
      setMessage("Plano de edição criado. Ainda não houve aplicação no vídeo.");
    }
    setGenerating(false);
  }

  async function decide() {
    if (!edit || !confirmAction || pending) return;
    const id = asId(pick(edit, ["id"]));
    if (!id) return;
    if (confirmAction === "approve" && phrase.trim() !== "APROVO") return;

    setPending(true);
    setError(null);
    setMessage(null);
    const result = await requestJson(`/api/creative-edits/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        confirmAction === "approve"
          ? { action: "approve", confirmPhrase: phrase.trim() }
          : { action: "reject" },
      ),
    });

    if (!result.ok) {
      setError(result.error ?? "Não foi possível registrar a decisão.");
    } else {
      setEdit(asRecord(pick(result.data, ["edit"]) ?? result.data));
      setMessage(
        confirmAction === "approve"
          ? "Plano de edição aprovado. A aplicação real depende do processamento."
          : "Plano de edição recusado. Nenhuma alteração foi aplicada.",
      );
      setConfirmAction(null);
      setPhrase("");
    }
    setPending(false);
  }

  const selected = assets.find((item) => item.id === assetId) ?? null;
  const editStatus = edit ? String(pick(edit, ["status"]) ?? "PENDENTE") : "";
  const rows = edit ? flattenRows(edit) : [];

  return (
    <div className="flex flex-col gap-6">
      <Alert variant="warning" title="Isto é um plano de edição">
        A aplicação real depende de processamento de vídeo e <strong>não foi executada</strong> nesta tela. Aqui você só escolhe formato, registra observações e aprova ou recusa o plano.
      </Alert>

      {error && <Alert variant="destructive" role="alert">{error}</Alert>}
      {listError && (
        <Alert variant="warning" role="alert" title="Não foi possível listar seus vídeos">
          <p>{listError}</p>
          <p className="mt-1">
            Envie um vídeo na Central de Campanhas. Se a listagem não estiver disponível, comece por lá.
          </p>
          <Button asChild variant="outline" size="sm" className="mt-3">
            <Link href="/central" transitionTypes={["nav-forward"]}>
              <Upload aria-hidden /> Ir para a Central
            </Link>
          </Button>
        </Alert>
      )}
      {message && <Alert variant="success" role="status">{message}</Alert>}

      {loadingAssets ? (
        <div aria-busy="true" className="flex flex-col gap-4">
          <Skeleton className="h-64 rounded-xl" />
        </div>
      ) : assets.length === 0 ? (
        <EmptyState
          icon={Film}
          title="Nenhum vídeo encontrado"
          description="Envie um vídeo na Central de Campanhas para poder montar um plano de edição."
          action={
            <Button asChild>
              <Link href="/central" transitionTypes={["nav-forward"]}>
                Enviar vídeo na Central
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="atm-surface overflow-hidden">
            <CardHeader>
              <CardTitle>1. Escolha o criativo</CardTitle>
              <CardDescription>Vídeos já enviados para a sua organização.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <fieldset className="flex flex-col gap-2">
                <legend className="sr-only">Criativos disponíveis</legend>
                {assets.map((asset) => (
                  <label
                    key={asset.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-left transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
                      assetId === asset.id ? "border-primary bg-primary-soft" : "border-border bg-card hover:border-primary/40",
                    )}
                  >
                    <input
                      type="radio"
                      name="creative-asset"
                      value={asset.id}
                      checked={assetId === asset.id}
                      onChange={() => {
                        setAssetId(asset.id);
                        setEdit(null);
                        setConfirmAction(null);
                      }}
                      className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{asset.name}</span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        Identificador: {asset.id}
                      </span>
                      <Link
                        href={asset.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block text-xs text-primary underline underline-offset-4"
                        onClick={(event) => event.stopPropagation()}
                      >
                        Abrir arquivo
                      </Link>
                    </span>
                  </label>
                ))}
              </fieldset>
              {selected && (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Info aria-hidden className="size-4" /> Selecione um vídeo para gerar o plano.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="atm-surface overflow-hidden">
            <CardHeader>
              <CardTitle>2. Monte o plano de edição</CardTitle>
              <CardDescription>Escolha o formato e escreva o que você quer mudar.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(event) => void generate(event)} className="flex flex-col gap-5">
                <fieldset className="grid gap-3 sm:grid-cols-3">
                  <legend className="mb-2 text-sm font-medium">Formato</legend>
                  {FORMATS.map((item) => (
                    <label
                      key={item.id}
                      className={cn(
                        "flex cursor-pointer flex-col gap-1 rounded-xl border p-4 text-left transition-colors focus-within:ring-2 focus-within:ring-ring",
                        format === item.id ? "border-primary bg-primary-soft" : "border-border bg-card hover:border-primary/40",
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={formatId}
                          value={item.id}
                          checked={format === item.id}
                          onChange={() => setFormat(item.id)}
                          className="size-4 shrink-0 accent-[var(--primary)]"
                        />
                        <span className="text-sm font-semibold">{item.label}</span>
                      </span>
                      <span className="text-xs leading-relaxed text-muted-foreground">{item.hint}</span>
                    </label>
                  ))}
                </fieldset>

                <div className="flex flex-col gap-2">
                  <Label htmlFor={notesId}>Observações (opcional)</Label>
                  <Textarea
                    id={notesId}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Ex.: deixar a primeira frase mais curta e manter a chamada para ação no final."
                    maxLength={2000}
                  />
                </div>

                <Button type="submit" disabled={!assetId || generating}>
                  Gerar plano de edição
                </Button>
                <p className="text-xs text-muted-foreground">
                  Nenhum vídeo é alterado nesta etapa.
                </p>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {edit && (
        <Card className="atm-surface overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Plano de edição gerado</CardTitle>
              <CardDescription>
                {dateLabel(pick(edit, ["createdAt", "updatedAt"])) ?? "Prévia do plano"}
              </CardDescription>
            </div>
            <StatusPill label={editStatus} tone={metaStatusTone(editStatus)} />
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {rows.length === 0 ? (
              <p className="text-sm text-muted-foreground">O plano ainda não tem detalhes para mostrar.</p>
            ) : (
              <dl className="grid gap-3 sm:grid-cols-2">
                {rows.map((row) => (
                  <div key={row.label} className="rounded-xl border border-border bg-muted/40 p-4">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{row.label}</dt>
                    <dd className="mt-1 text-sm leading-relaxed">{display(row.value)}</dd>
                  </div>
                ))}
              </dl>
            )}

            <Alert variant="warning" title="Aplicação não executada">
              Aprovar este plano registra a decisão. A edição real depende de processamento e não aconteceu aqui.
            </Alert>

            {confirmAction && (
              <div className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary-soft p-5">
                <p className="text-sm font-semibold">
                  {confirmAction === "approve" ? "Confirmar aprovação" : "Confirmar recusa"}
                </p>
                {confirmAction === "approve" ? (
                  <>
                    <Label htmlFor={confirmId}>Digite exatamente &quot;APROVO&quot;</Label>
                    <Input
                      id={confirmId}
                      value={phrase}
                      onChange={(event) => setPhrase(event.target.value)}
                      autoComplete="off"
                      disabled={pending}
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void decide()}
                      disabled={pending || phrase.trim() !== "APROVO"}
                    >
                      Confirmar aprovação
                    </Button>
                  </>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="destructive" onClick={() => void decide()} disabled={pending}>
                      Confirmar recusa
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmAction(null)} disabled={pending}>
                      Voltar
                    </Button>
                  </div>
                )}
              </div>
            )}

            {!confirmAction && (
              <div className="flex flex-wrap gap-2 border-t border-border pt-5">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => { setConfirmAction("approve"); setPhrase(""); }}
                  disabled={pending}
                >
                  <Check aria-hidden /> Aprovar plano
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => { setConfirmAction("reject"); setPhrase(""); }}
                  disabled={pending}
                >
                  <CircleSlash aria-hidden /> Recusar plano
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

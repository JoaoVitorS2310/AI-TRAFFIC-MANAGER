"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { BellRing, MessageCircle } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/ui/status-pill";
import { asRecord, display, flattenRows, pick, requestJson, type JsonRecord } from "@/components/lib/client-api";

type Action = "opt-in" | "opt-out" | "verify";

const statusLabels: Record<string, string> = {
  NONE: "Sem preferência",
  PENDING_VERIFICATION: "Aguardando verificação",
  VERIFIED: "Verificado",
  OPTED_OUT: "Desativado",
};

function statusOf(preference: JsonRecord | null): string {
  const status = pick(preference ?? {}, ["status"]);
  return typeof status === "string" && status.trim() ? status : "NONE";
}

function enabledLabel(preference: JsonRecord | null): string {
  const status = statusOf(preference);
  return statusLabels[status] ?? status;
}

export function WhatsAppPanel() {
  const phoneId = useId();
  const codeId = useId();
  const [preference, setPreference] = useState<JsonRecord | null>(null);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [setupWarning, setSetupWarning] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await requestJson("/api/notifications/whatsapp");
    if (!result.ok) {
      setError(result.error ?? "Não foi possível carregar a preferência de notificações.");
    } else {
      setPreference(asRecord(pick(result.data, ["preference"]) ?? result.data));
      const savedPhone = pick(asRecord(pick(result.data, ["preference"]) ?? result.data), ["phone"]);
      if (typeof savedPhone === "string") setPhone(savedPhone);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(action: Action, event?: { preventDefault(): void }) {
    event?.preventDefault();
    if (pending) return;
    if (action === "opt-in" && !phone.trim()) {
      setError("Informe o número de telefone para ativar as notificações.");
      return;
    }
    if (action === "verify" && !code.trim()) {
      setError("Informe o código recebido para verificar.");
      return;
    }

    setPending(action);
    setError(null);
    setSetupWarning(null);
    setMessage(null);

    const result = await requestJson("/api/notifications/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        ...(action === "opt-in" ? { phone: phone.trim() } : {}),
        ...(action === "verify" ? { code: code.trim() } : {}),
      }),
    });

    if (!result.ok) {
      const detail = result.error ?? "Não foi possível concluir.";
      const missingConfig =
        typeof result.data.code === "string" && /config|credential/i.test(result.data.code);
      if (action === "verify" && (missingConfig || /config|configurad|credencial|business/i.test(detail))) {
        setSetupWarning(
          `${detail} A verificação depende de WhatsApp Business configurado; sem isso nenhum código é enviado.`,
        );
      } else {
        setError(detail);
      }
    } else {
      const updated = asRecord(pick(result.data, ["preference"]) ?? result.data);
      if (Object.keys(updated).length > 0) setPreference(updated);
      setMessage(
        action === "opt-in"
          ? "Preferência de recebimento registrada. Ainda é preciso verificar o número."
          : action === "opt-out"
            ? "Notificações desativadas. Nenhuma mensagem será enviada."
            : "Número verificado. Notificações habilitadas para a preferência registrada.",
      );
      if (action === "verify") setCode("");
    }
    setPending(null);
  }

  async function requestCode() {
    if (pending) return;
    setPending("verify");
    setError(null);
    setSetupWarning(null);
    setMessage(null);
    const result = await requestJson("/api/notifications/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify" }),
    });
    if (!result.ok) {
      const detail = result.error ?? "Não foi possível enviar o código.";
      if (/config|configurad|credencial|business/i.test(detail)) {
        setSetupWarning(`${detail} Configure o WhatsApp Business antes de tentar de novo.`);
      } else {
        setError(detail);
      }
    } else {
      const note = typeof result.data.note === "string" ? result.data.note : null;
      setMessage(note ?? "Código solicitado.");
      const updated = asRecord(pick(result.data, ["preference"]) ?? result.data);
      if (Object.keys(updated).length > 0) setPreference(updated);
    }
    setPending(null);
  }

  const rows = preference ? flattenRows(preference, ["details", "preference"]) : [];

  return (
    <div className="flex flex-col gap-6">
      <Alert variant="info" title="Envio consciente">
        Nenhuma mensagem é enviada sem sua ativação explícita e verificação do número. O envio depende de WhatsApp Business configurado para a sua organização.
      </Alert>

      {error && <Alert variant="destructive" role="alert">{error}</Alert>}
      {setupWarning && (
        <Alert variant="warning" role="alert" title="Verificação indisponível">
          <p>{setupWarning}</p>
          <p className="mt-1">Configure o WhatsApp Business antes de tentar de novo. Nenhum código foi enviado.</p>
        </Alert>
      )}
      {message && <Alert variant="success" role="status">{message}</Alert>}

      {loading ? (
        <div aria-busy="true" className="flex flex-col gap-4">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-52 rounded-xl" />
        </div>
      ) : (
        <>
          <Card className="atm-surface overflow-hidden">
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>Preferência atual</CardTitle>
                <CardDescription>Situação registrada pelo sistema.</CardDescription>
              </div>
              <StatusPill
                label={enabledLabel(preference)}
                tone={statusOf(preference) === "VERIFIED" ? "success" : statusOf(preference) === "PENDING_VERIFICATION" ? "warning" : "neutral"}
              />
            </CardHeader>
            <CardContent>
              {rows.length === 0 ? (
                <p className="text-sm text-muted-foreground">Ainda não há preferência registrada.</p>
              ) : (
                <dl className="grid gap-3 sm:grid-cols-2">
                  {rows.map((row) => (
                    <div key={row.label} className="rounded-xl border border-border bg-muted/40 p-4">
                      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{row.label}</dt>
                      <dd className="mt-1 text-sm break-words">{display(row.value)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="atm-surface overflow-hidden">
              <CardHeader>
                <CardTitle>Ativar ou desativar</CardTitle>
                <CardDescription>Você controla se quer receber avisos no WhatsApp.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={(event) => void submit("opt-in", event)} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor={phoneId}>Número com DDD</Label>
                    <Input
                      id={phoneId}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(event) => { setPhone(event.target.value); setError(null); }}
                      placeholder="Ex.: 62 99999-0000"
                      maxLength={30}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={pending !== null || !phone.trim()}>
                      {!pending && <BellRing aria-hidden />}
                      Ativar notificações
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={(event) => void submit("opt-out", event)}
                      disabled={pending !== null}
                    >
                      Desativar notificações
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="atm-surface overflow-hidden">
              <CardHeader>
                <CardTitle>Verificar número</CardTitle>
                <CardDescription>Informe o código enviado para o número cadastrado.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={(event) => void submit("verify", event)} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor={codeId}>Código de verificação</Label>
                    <Input
                      id={codeId}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={code}
                      onChange={(event) => { setCode(event.target.value); setError(null); }}
                      maxLength={12}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={pending !== null || !code.trim()}>
                      {!pending && <MessageCircle aria-hidden />}
                      Verificar número
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void requestCode()}
                      disabled={pending !== null || statusOf(preference) === "VERIFIED" || statusOf(preference) === "OPTED_OUT"}
                    >
                      Enviar código
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Peça o código antes de digitar. Não reenviamos automaticamente.
                  </p>
                </form>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

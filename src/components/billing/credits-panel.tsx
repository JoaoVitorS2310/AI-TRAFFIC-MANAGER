"use client";

import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { Coins } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCents } from "@/lib/format";
import { asArray, asRecord, centsFrom, dateLabel, display, pick, requestJson, reaisToCents, type JsonRecord } from "@/components/lib/client-api";

export function CreditsPanel() {
  const amountId = useId();
  const [balanceCents, setBalanceCents] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<JsonRecord[]>([]);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pixUnavailable, setPixUnavailable] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await requestJson("/api/credits");
    if (!result.ok) {
      setError(result.error ?? "Não foi possível carregar seu saldo.");
    } else {
      const balance = asRecord(pick(result.data, ["balance"]));
      setBalanceCents(
        centsFrom(pick(balance, ["balanceCents"]) ?? pick(result.data, ["balanceCents"])),
      );
      setTransactions(asArray(pick(result.data, ["transactions"])).map(asRecord));
      const pix = asRecord(pick(result.data, ["pix"]));
      if (pix.available === false) {
        const reason = typeof pix.reason === "string" && pix.reason.trim() ? pix.reason : null;
        setPixUnavailable(
          reason
            ? `PIX indisponível: ${reason}`
            : "PIX indisponível no momento. Nenhum QR code ou dados de pagamento foram gerados.",
        );
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function requestTopUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountCents = reaisToCents(amount);
    if (amountCents === null) {
      setError("Informe um valor em reais maior que zero.");
      setPixUnavailable(null);
      return;
    }

    setSubmitting(true);
    setError(null);
    setMessage(null);
    setPixUnavailable(null);

    const result = await requestJson("/api/credits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amountCents }),
    });

    if (!result.ok) {
      setError(result.error ?? "Não foi possível registrar a solicitação.");
    } else {
      const pix = asRecord(pick(result.data, ["pix"]));
      if (pix.available === false) {
        const reason = typeof pix.reason === "string" && pix.reason.trim() ? pix.reason : null;
        setPixUnavailable(
          reason
            ? `PIX indisponível: ${reason}`
            : "PIX indisponível no momento. Nenhum QR code ou dados de pagamento foram gerados.",
        );
      } else {
        setMessage("Solicitação registrada. Siga apenas as instruções de pagamento fornecidas pelo sistema.");
      }
      await load();
    }
    setSubmitting(false);
  }

  return (
    <div className="flex flex-col gap-6">
      {error && <Alert variant="destructive" role="alert">{error}</Alert>}
      {message && <Alert variant="success" role="status">{message}</Alert>}
      {pixUnavailable && (
        <Alert variant="warning" role="alert" title="Recarga PIX não disponível">
          <p>{pixUnavailable}</p>
          <p className="mt-1">Não inventamos QR code, valor mínimo ou prazo de liberação.</p>
        </Alert>
      )}

      {loading ? (
        <div aria-busy="true" className="flex flex-col gap-4">
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      ) : (
        <>
          <Card className="atm-surface overflow-hidden">
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>Saldo de créditos</CardTitle>
                <CardDescription>Valores em reais, convertidos a partir dos centavos registrados no sistema.</CardDescription>
              </div>
              <span className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Coins aria-hidden className="size-5" />
              </span>
            </CardHeader>
            <CardContent>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Disponível</p>
              <p className="mt-1 text-3xl font-semibold tabular-nums sm:text-4xl">
                {balanceCents === null ? "—" : formatCents(balanceCents)}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">O saldo é o registrado pelo sistema; nenhum valor é estimado nesta tela.</p>
            </CardContent>
          </Card>

          <Card className="atm-surface overflow-hidden">
            <CardHeader>
              <CardTitle>Solicitar recarga</CardTitle>
              <CardDescription>Você escolhe o valor. Nenhuma cobrança acontece nesta etapa.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(event) => void requestTopUp(event)} className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <div className="flex w-full flex-col gap-2 sm:max-w-xs">
                  <Label htmlFor={amountId}>Valor em reais</Label>
                  <div className="relative">
                    <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">R$</span>
                    <Input
                      id={amountId}
                      inputMode="decimal"
                      autoComplete="off"
                      value={amount}
                      onChange={(event) => { setAmount(event.target.value); setError(null); }}
                      placeholder="0,00"
                      className="pl-11 tabular-nums"
                    />
                  </div>
                </div>
                <Button type="submit" disabled={submitting}>
                  Solicitar recarga
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="atm-surface overflow-hidden">
            <CardHeader>
              <CardTitle>Histórico</CardTitle>
              <CardDescription>Movimentações registradas na sua conta.</CardDescription>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <EmptyState
                  icon={Coins}
                  title="Nenhuma movimentação"
                  description="Quando houver créditos ou recargas registrados, eles aparecem aqui."
                />
              ) : (
                <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
                  {transactions.map((item, index) => {
                    const id = pick(item, ["id"]) ?? index;
                    const value = pick(item, ["amountCents", "amount", "value"]);
                    return (
                      <li key={String(id)} className="flex flex-wrap items-center justify-between gap-3 p-4">
                        <div className="min-w-0">
                          <p className="text-sm font-medium">
                            {display(pick(item, ["description", "type", "kind", "status"]))}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {dateLabel(pick(item, ["createdAt", "date"])) ?? "Sem data informada"}
                          </p>
                        </div>
                        <span className="text-sm font-semibold tabular-nums">
                          {typeof value === "number" ? formatCents(value) : display(value)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

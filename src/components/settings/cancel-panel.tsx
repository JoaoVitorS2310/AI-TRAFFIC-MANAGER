"use client";

import { useState } from "react";
import { AlertTriangle, Check, Gift, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const REASONS = [
  "Estou usando pouco",
  "Preço alto",
  "Não entrega o que eu precisava",
  "Vou usar outro produto",
  "Motivo temporário",
  "Outro motivo",
];

type Step = "closed" | "survey" | "offer" | "done";

export function CancelPanel({ planName, currentPeriodEnd }: { planName: string; currentPeriodEnd?: string | null }) {
  const [step, setStep] = useState<Step>("closed");
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [periodEnd, setPeriodEnd] = useState<string | null>(currentPeriodEnd ?? null);

  async function confirmCancel() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/billing/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, note: note.trim() || null }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível cancelar.");
      setPeriodEnd(payload.currentPeriodEnd ?? null);
      setStep("done");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível cancelar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-warning/30">
      <CardContent className="flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Cancelar assinatura</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Se cancelar, você continua com o plano {planName} pelos próximos 30 dias.
            </p>
          </div>
          {step === "closed" && (
            <Button variant="outline" size="sm" onClick={() => setStep("survey")}>
              Cancelar assinatura
            </Button>
          )}
        </div>

        {step === "survey" && (
          <div className="atm-state-in flex flex-col gap-4 border-t border-border pt-4">
            <p className="text-sm font-medium">O que motivou o cancelamento?</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {REASONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setReason(item)}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                    reason === item ? "border-primary bg-primary-soft text-primary" : "border-border hover:border-border-strong",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Conte mais (opcional)"
              maxLength={500}
              className="min-h-20"
            />
            {error && <Alert variant="destructive" role="alert">{error}</Alert>}
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setStep("offer")}>Continuar</Button>
              <Button variant="ghost" onClick={() => setStep("closed")}>Voltar</Button>
            </div>
          </div>
        )}

        {step === "offer" && (
          <div className="atm-state-in flex flex-col gap-4 border-t border-border pt-4">
            <div className="flex items-start gap-3 rounded-lg bg-success-soft p-4 text-sm text-success">
              <Gift aria-hidden className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-semibold">Antes de ir: 15% de desconto para continuar</p>
                <p className="mt-1">Aplicamos 15% de desconto na próxima cobrança se você ficar mais um mês com a gente.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-lg border border-border bg-card p-4 text-sm">
              <AlertTriangle aria-hidden className="mt-0.5 size-5 shrink-0 text-warning" />
              <p>
                Se cancelar mesmo assim, seu acesso continua por <strong>30 dias</strong>. Depois disso a conta volta ao plano Básico e você receberá a notificação de cancelamento por e-mail.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => { setStep("closed"); setReason(REASONS[0]); setNote(""); }}>
                <Check aria-hidden /> Aceitar desconto e continuar
              </Button>
              <Button variant="outline" onClick={() => void confirmCancel()} disabled={loading}>
                {loading ? <Loader2 aria-hidden className="animate-spin" /> : null}
                Cancelar mesmo assim
              </Button>
            </div>
          </div>
        )}

        {step === "done" && (
          <div className="atm-state-in flex flex-col gap-2 border-t border-border pt-4 text-sm">
            <p className="font-semibold text-success">Assinatura cancelada.</p>
            <p className="text-muted-foreground">
              Você continua com acesso até {periodEnd ? new Date(periodEnd).toLocaleDateString("pt-BR") : "os próximos 30 dias"}. A notificação de cancelamento será enviada para o e-mail da conta.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

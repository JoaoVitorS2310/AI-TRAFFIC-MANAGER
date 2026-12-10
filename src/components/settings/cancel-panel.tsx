"use client";

import { useState } from "react";
import { AlertTriangle, Check, Gift, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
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

export function CancelPanel({ planName, currentPeriodEnd, commitmentEnd }: { planName: string; currentPeriodEnd?: string | null; commitmentEnd?: string | null }) {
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
    <div className="rounded-2xl border border-destructive/25 bg-destructive/5 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertTriangle aria-hidden className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="text-lg font-semibold tracking-tight">Cancelar assinatura</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Se cancelar, você continua com o plano {planName} pelos próximos <strong className="text-foreground">30 dias</strong>. Depois disso, a conta volta ao plano Básico.
          </p>
          {commitmentEnd && new Date(commitmentEnd).getTime() > Date.now() && (
            <p className="mt-2 text-xs text-muted-foreground">
              Plano anual: 12 parcelas mensais. O cancelamento só é permitido após {new Date(commitmentEnd).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}.
            </p>
          )}
        </div>
      </div>

      {step === "closed" && (
        <Button variant="outline" size="lg" className="mt-5 w-full border-destructive/30 text-destructive" onClick={() => setStep("survey")}>
          Cancelar minha assinatura
        </Button>
      )}

      {step === "survey" && (
        <div className="atm-state-in mt-5 flex flex-col gap-4 border-t border-border pt-5">
          <p className="text-sm font-medium">O que motivou o cancelamento?</p>
          <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Motivo do cancelamento">
            {REASONS.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={reason === item}
                onClick={() => setReason(item)}
                className={cn(
                  "rounded-xl border px-4 py-3 text-left text-sm transition-transform hover:-translate-y-px",
                  reason === item ? "border-primary bg-primary-soft text-primary" : "border-border bg-card",
                )}
              >
                {item}
              </button>
            ))}
          </div>
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-label="Detalhes do cancelamento (opcional)"
            placeholder="Conte mais (opcional)"
            maxLength={500}
            className="min-h-20"
          />
          {error && <Alert variant="destructive" role="alert">{error}</Alert>}
          <div className="flex flex-wrap gap-2">
            <Button size="lg" onClick={() => setStep("offer")}>Continuar</Button>
            <Button size="lg" variant="ghost" onClick={() => setStep("closed")}>Voltar</Button>
          </div>
        </div>
      )}

      {step === "offer" && (
        <div className="atm-state-in mt-5 flex flex-col gap-4 border-t border-border pt-5">
          <div className="flex items-start gap-3 rounded-xl bg-success-soft p-4 text-sm text-success">
            <Gift aria-hidden className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-semibold">Antes de ir: 15% de desconto para continuar</p>
              <p className="mt-1">Aplicamos 15% de desconto na próxima cobrança se você ficar mais um mês com a gente.</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Se cancelar mesmo assim, você mantém o acesso por 30 dias e recebe a notificação por e-mail.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" onClick={() => { setStep("closed"); setReason(REASONS[0]); setNote(""); }}>
              <Check aria-hidden /> Aceitar desconto e continuar
            </Button>
            <Button size="lg" variant="outline" onClick={() => void confirmCancel()} disabled={loading}>
              {loading ? <Loader2 aria-hidden className="animate-spin" /> : null}
              Cancelar mesmo assim
            </Button>
          </div>
        </div>
      )}

      {step === "done" && (
        <div role="status" className="atm-state-in mt-5 flex flex-col gap-2 border-t border-border pt-5 text-sm">
          <p className="font-semibold text-success">Assinatura cancelada.</p>
          <p className="text-muted-foreground">
            Você continua com acesso até {periodEnd ? new Date(periodEnd).toLocaleDateString("pt-BR") : "os próximos 30 dias"}. A notificação de cancelamento será enviada para o e-mail da conta.
          </p>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, CreditCard, Loader2, Sparkles } from "lucide-react";
import { PLANS, PREMIUM_FEATURES } from "@/lib/plans/catalog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CancelPanel } from "@/components/settings/cancel-panel";
import { cn } from "@/lib/utils";

export function PlansPanel({
  currentPlan,
  status,
  canManage,
  currentPeriodEnd,
}: {
  currentPlan: string;
  status: string;
  canManage: boolean;
  currentPeriodEnd?: string | null;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState(currentPlan);
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [showPayment, setShowPayment] = useState(false);

  const active = PLANS.find((item) => item.code === plan) ?? PLANS[0];

  async function select(code: string) {
    setLoading(code);
    setMessage(null);
    try {
      const response = await fetch("/api/billing/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode: code }),
      });
      const payload = await response.json();
      if (!response.ok && !payload.unchanged) throw new Error(payload.error ?? "Não foi possível trocar de plano.");
      setPlan(code);
      setMessage(`Plano ${PLANS.find((item) => item.code === code)?.name} selecionado. A troca passa a valer a partir do próximo mês.`);
      setShowPayment(false);
      router.refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível trocar de plano.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">
            Plano atual: <strong>{active.name}</strong> · {active.priceLabel} · status: {status.toLowerCase()}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Trocas de plano entram em vigor a partir do próximo mês.
            {currentPeriodEnd ? ` Ciclo atual até ${new Date(currentPeriodEnd).toLocaleDateString("pt-BR")}.` : ""}
          </p>
        </div>
        <Badge variant="outline">{status}</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {PLANS.map((item, index) => {
          const isActive = item.code === plan;
          const premium = item.code === "PREMIUM";
          const limits = item.limits;
          return (
            <div
              key={item.code}
              className={cn(
                "atm-surface relative flex flex-col overflow-hidden rounded-xl border p-5 transition-all duration-200",
                isActive ? "border-primary shadow-md" : "border-border hover:border-border-strong hover:shadow-sm",
              )}
              style={{ "--stagger-index": index } as React.CSSProperties}
            >
              {premium && <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary to-success" />}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{item.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                </div>
                {isActive && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2 py-1 text-xs font-medium text-primary-foreground">
                    <Check className="size-3" /> Atual
                  </span>
                )}
              </div>
              <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums">{item.priceLabel}</p>
              <ul className="mt-4 flex-1 space-y-1.5 text-xs text-muted-foreground">
                <li>{limits.maxAdAccounts} conta(s) de anúncios · {limits.maxUsers} usuário(s)</li>
                <li>{limits.maxAiRequestsPerMonth === null ? "IA ilimitada" : `${limits.maxAiRequestsPerMonth} usos de IA/mês`}</li>
                <li>{limits.maxOptimizationExecutionsPerMonth === null ? "Otimizações ilimitadas" : `${limits.maxOptimizationExecutionsPerMonth} otimização(ão)/mês`}</li>
                <li>
                  {limits.maxReportsPerMonth === null ? "Relatórios ilimitados" : `${limits.maxReportsPerMonth} relatórios/mês`}
                  {" · "}
                  {limits.chatHistoryRetentionDays === null ? "histórico ilimitado" : `${limits.chatHistoryRetentionDays} dias de histórico`}
                </li>
                {premium && (
                  <li className="flex items-start gap-1.5 pt-1 font-medium text-primary">
                    <Sparkles aria-hidden className="mt-0.5 size-3 shrink-0" />
                    {PREMIUM_FEATURES[0].label}
                  </li>
                )}
              </ul>
              {canManage && !isActive && (
                <Button
                  size="sm"
                  className="mt-5 w-full"
                  onClick={() => void select(item.code)}
                  disabled={loading !== null}
                >
                  {loading === item.code ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight aria-hidden className="size-4" />}
                  Trocar para {item.name}
                </Button>
              )}
              {canManage && isActive && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-5 w-full"
                  onClick={() => setShowPayment((value) => !value)}
                >
                  <CreditCard aria-hidden className="size-4" /> Pagar / atualizar pagamento
                </Button>
              )}
              {canManage && isActive && showPayment && (
                <Button asChild size="sm" className="mt-2 w-full">
                  <Link href={`/pagamento?plano=${plan}`}>Ir para o pagamento <ArrowRight aria-hidden className="size-4" /></Link>
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}

      {canManage && (
        <CancelPanel
          planName={active.name}
          currentPeriodEnd={currentPeriodEnd}
        />
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        Valores em reais, por mês, cobrados pelo Stripe quando configurado. A execução automática de otimizações continua exigindo aprovação humana.
      </p>
    </section>
  );
}

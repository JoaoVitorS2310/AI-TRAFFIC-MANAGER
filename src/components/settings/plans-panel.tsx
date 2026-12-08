"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { PLANS } from "@/lib/plans/catalog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PlansPanel({
  currentPlan,
  status,
  canManage,
}: {
  currentPlan: string;
  status: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState(currentPlan);
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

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
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível alterar o plano");
      setPlan(code);
      setMessage("Plano atualizado. Os novos limites já estão em vigor.");
      router.refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível alterar o plano.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Planos e assinatura</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Plano atual: <strong>{plan}</strong> · status: {status}
          </p>
        </div>
        <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          Cobrança real não implementada
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {PLANS.map((item) => {
          const active = item.code === plan;
          return (
            <div
              key={item.code}
              className={cn(
                "flex flex-col rounded-xl border p-4",
                active ? "border-primary bg-accent/40" : "border-border bg-background/40",
              )}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{item.name}</h3>
                {active && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-1 text-xs font-medium text-primary-foreground">
                    <Check className="size-3" /> Atual
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
              <p className="mt-3 text-sm font-medium">{item.priceLabel}</p>
              <ul className="mt-3 flex-1 space-y-1 text-xs text-muted-foreground">
                <li>{item.limits.maxAdAccounts} conta(s) de anúncios</li>
                <li>{item.limits.maxUsers} usuário(s)</li>
                <li>{item.limits.maxProposalsPerMonth} propostas/mês</li>
                <li>Alteração de orçamento até {item.limits.maxBudgetChangePct}%</li>
              </ul>
              {canManage && !active && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-4"
                  onClick={() => select(item.code)}
                  disabled={loading !== null}
                >
                  {loading === item.code ? <Loader2 className="size-4 animate-spin" /> : null}
                  Selecionar
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {message && <p className="mt-4 text-sm text-muted-foreground">{message}</p>}
      <p className="mt-4 text-xs text-muted-foreground">
        A seleção altera apenas os limites da conta. Não há cobrança nem emissão de fatura enquanto
        o gateway de pagamento não for configurado.
      </p>
    </section>
  );
}

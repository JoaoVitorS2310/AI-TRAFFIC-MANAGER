"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check, CreditCard, Loader2, Sparkles } from "lucide-react";
import { PLANS, PREMIUM_FEATURES } from "@/lib/plans/catalog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function PlansPanel({
  currentPlan,
  status,
  canManage,
  checkoutConfigured = false,
  hasStripeCustomer = false,
}: {
  currentPlan: string;
  status: string;
  canManage: boolean;
  checkoutConfigured?: boolean;
  hasStripeCustomer?: boolean;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState(currentPlan);
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function post(path: string, body: unknown): Promise<{ url?: string; error?: string }> {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error ?? "Não foi possível concluir.");
    return payload;
  }

  async function select(code: string) {
    setLoading(code);
    setMessage(null);
    try {
      if (checkoutConfigured) {
        const payload = await post("/api/billing/checkout", { planCode: code, returnTo: "/settings" });
        if (!payload.url) throw new Error("O Stripe não retornou o checkout.");
        window.location.assign(payload.url);
        return;
      }
      await post("/api/billing/plan", { planCode: code });
      setPlan(code);
      setMessage("Plano de demonstração atualizado. Os novos limites já estão em vigor.");
      router.refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível alterar o plano.");
    } finally {
      setLoading(null);
    }
  }

  async function openPortal() {
    setLoading("portal");
    setMessage(null);
    try {
      const payload = await post("/api/billing/portal", {});
      if (!payload.url) throw new Error("O Stripe não retornou o portal.");
      window.location.assign(payload.url);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível abrir o portal.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Plano atual: <strong>{plan}</strong> · status: {status}
        </p>
        <Badge variant={checkoutConfigured ? "success" : "warning"}>
          {checkoutConfigured ? "Stripe conectado" : "Modo demonstração"}
        </Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {PLANS.map((item, index) => {
          const active = item.code === plan;
          const premium = item.code === "PREMIUM";
          return (
            <div
              key={item.code}
              className={cn(
                "atm-surface relative flex flex-col overflow-hidden rounded-xl border p-5 transition-all duration-200",
                active ? "border-primary shadow-md" : "border-border hover:border-border-strong hover:shadow-sm",
              )}
              style={{ "--stagger-index": index } as React.CSSProperties}
            >
              {premium && <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary to-success" />}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{item.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                </div>
                {active && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2 py-1 text-xs font-medium text-primary-foreground">
                    <Check className="size-3" /> Atual
                  </span>
                )}
              </div>
              <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums">{item.priceLabel}</p>
              <ul className="mt-4 flex-1 space-y-1.5 text-xs text-muted-foreground">
                <li>{item.limits.maxAdAccounts} conta(s) de anúncios · {item.limits.maxUsers} usuário(s)</li>
                <li>{item.limits.maxProposalsPerMonth} propostas/mês · até {item.limits.maxBudgetChangePct}% por ajuste</li>
                <li>
                  {item.limits.maxReportsPerMonth === null
                    ? "Relatórios ilimitados"
                    : `${item.limits.maxReportsPerMonth} relatórios/mês`}
                  {" · "}
                  {item.limits.chatHistoryRetentionDays === null
                    ? "histórico ilimitado"
                    : `${item.limits.chatHistoryRetentionDays} dias de histórico`}
                </li>
                {premium && (
                  <li className="flex items-start gap-1.5 pt-1 font-medium text-primary">
                    <Sparkles aria-hidden className="mt-0.5 size-3 shrink-0" />
                    Execução de otimizações aprovadas
                  </li>
                )}
              </ul>
              {canManage && !active && (
                <Button
                  size="sm"
                  className="mt-5 w-full"
                  onClick={() => select(item.code)}
                  disabled={loading !== null}
                >
                  {loading === item.code ? <Loader2 className="size-4 animate-spin" /> : <CreditCard aria-hidden className="size-4" />}
                  {checkoutConfigured ? "Assinar com Stripe" : "Selecionar (demo)"}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {premiumFeaturesBlock()}

      {checkoutConfigured && hasStripeCustomer && canManage && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card/70 p-4">
          <p className="text-sm text-muted-foreground">Precisa cancelar ou trocar o método de pagamento?</p>
          <Button variant="outline" size="sm" onClick={openPortal} disabled={loading !== null}>
            {loading === "portal" ? <Loader2 className="size-4 animate-spin" /> : <ArrowUpRight aria-hidden className="size-4" />}
            Gerenciar assinatura
          </Button>
        </div>
      )}

      {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
      <p className="text-xs leading-relaxed text-muted-foreground">
        {checkoutConfigured
          ? "Pagamentos mensais processados pelo Stripe em BRL. O plano só muda depois que o webhook confirmar a assinatura. Cancelamentos são feitos no portal do Stripe."
          : "Sem STRIPE_SECRET_KEY, a seleção altera apenas os limites locais para demonstração. Nenhuma cobrança é feita."}
      </p>
    </section>
  );
}

function premiumFeaturesBlock() {
  return (
    <div className="rounded-xl border border-primary/25 bg-primary-soft p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-primary">
        <Sparkles aria-hidden className="size-4" /> Exclusivo do Premium
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {PREMIUM_FEATURES.map((feature) => (
          <li key={feature.key} className="text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">{feature.label}.</span> {feature.description}
          </li>
        ))}
      </ul>
    </div>
  );
}

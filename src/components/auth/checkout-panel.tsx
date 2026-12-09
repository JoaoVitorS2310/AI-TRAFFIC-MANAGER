"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LiquidCheckout, type LiquidPayDetails } from "@/components/ui/liquid-glass-checkout";

export function CheckoutPanel({
  planCode,
  planName,
  priceLabel,
  priceCents,
  annualPriceCents,
  annualDiscountPercent,
  configured,
  merchant,
  publishableKey,
  provider = "stripe",
  pagarmePublicKey = "",
  initialCycle = "monthly",
}: {
  planCode: string;
  planName: string;
  priceLabel: string;
  priceCents: number;
  annualPriceCents: number;
  annualDiscountPercent: number;
  configured: boolean;
  merchant: string;
  publishableKey: string;
  provider?: "stripe" | "pagarme";
  pagarmePublicKey?: string;
  initialCycle?: "monthly" | "annual";
}) {
  const router = useRouter();
  const [cycle, setCycle] = useState<"monthly" | "annual">(initialCycle);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const money = (cents: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);

  async function demoPay(_details: LiquidPayDetails) {
    await new Promise((resolve) => setTimeout(resolve, 1100));
    return { demo: true };
  }

  async function gatewayPay(details: LiquidPayDetails) {
    setError(null);
    if (details.method !== "card") throw new Error("Use o formulário de cartão para pagar.");
    const [mm, yy] = details.expiry.split("/");
    const month = Number(mm);
    const year = 2000 + Number(yy);
    if (!month || !year) throw new Error("Validade inválida.");

    let payload: { error?: string; ok?: boolean };

    if (provider === "pagarme") {
      if (!pagarmePublicKey) throw new Error("PAGARME_PUBLIC_KEY não configurada.");
      // Tokenização feita diretamente na Pagar.me com a chave pública — a secret nunca sai do servidor.
      const tokenResponse = await fetch(
        `https://api.pagar.me/core/v5/tokens?appId=${encodeURIComponent(pagarmePublicKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "card",
            card: {
              number: details.number,
              holder_name: details.name,
              exp_month: String(month),
              exp_year: String(year),
              cvv: details.cvc,
            },
          }),
        },
      );
      const tokenPayload = await tokenResponse.json();
      if (!tokenResponse.ok || !tokenPayload.id) {
        throw new Error(tokenPayload.message ?? "Não foi possível tokenizar o cartão.");
      }

      const response = await fetch("/api/billing/pagarme/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: tokenPayload.id,
          planCode,
          cycle,
          holderName: details.name,
        }),
      });
      payload = await response.json();
    } else {
      // Stripe exige Elements para cartão; use o checkout incorporado nesse modo.
      throw new Error("Para Stripe, use o checkout incorporado. Troque PAYMENT_PROVIDER para pagarme.");
    }

    if (payload.error) throw new Error(payload.error);
    window.setTimeout(() => {
      router.replace("/dashboard?checkout=success");
      router.refresh();
    }, 1800);
    return { paid: true };
  }

  async function enterDemo() {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/billing/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível ativar o plano demo.");
      router.replace("/dashboard?checkout=success");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível ativar o plano demo.");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Plano selecionado</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">{planName} <span className="text-base text-muted-foreground">{priceLabel}</span></p>
        </div>
        <Badge variant={configured ? "success" : "warning"}>
          {configured ? "Pagamento seguro" : "Modo demonstração"}
        </Badge>
      </div>

      <div className="ctrl-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          {(["monthly", "annual"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setCycle(option)}
              className={`rounded-full px-4 py-2 text-sm transition-transform hover:-translate-y-px ${cycle === option ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
            >
              {option === "monthly" ? "Mensal" : `Anual · ${annualDiscountPercent}% off`}
            </button>
          ))}
        </div>
        <div className="text-sm">
          {cycle === "monthly" ? (
            <p className="text-muted-foreground">{money(priceCents)} por mês</p>
          ) : (
            <div className="text-left">
              <p className="font-semibold text-primary">
                Economize {annualDiscountPercent}% · {money(priceCents * 12 - annualPriceCents)}
              </p>
              <p className="text-muted-foreground">
                {money(annualPriceCents)} cobrados uma vez · equivale a {money(annualPriceCents / 12)}/mês
              </p>
            </div>
          )}
        </div>
      </div>

      <Card className="atm-surface overflow-hidden">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col items-center gap-4">
            <LiquidCheckout
              amount={(cycle === "annual" ? annualPriceCents : priceCents) / 100}
              currency="BRL"
              locale="pt-BR"
              merchant={merchant}
              tone="dark"
              layout="form"
              onPay={configured ? gatewayPay : demoPay}
              note={configured
                ? `Cartão tokenizado pela ${provider === "pagarme" ? "Pagar.me" : "Stripe"} · ${cycle === "annual" ? "cobrança anual única" : "cobrança mensal"}`
                : "Checkout visual · nenhuma cobrança é feita"}
              resetAfter={0}
            />
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="destructive" role="alert">{error}</Alert>}

      {!configured && (
        <div className="flex flex-col items-center gap-2">
          <Button variant="outline" onClick={() => void enterDemo()} disabled={loading} className="w-full sm:w-auto">
            {loading ? <Loader2 aria-hidden className="animate-spin" /> : <ArrowRight aria-hidden />}
            Entrar demo (sem cobrança)
          </Button>
          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            A opção demo libera os limites do plano {planName} apenas para demonstração, sem pagamento.
          </p>
        </div>
      )}
    </div>
  );
}

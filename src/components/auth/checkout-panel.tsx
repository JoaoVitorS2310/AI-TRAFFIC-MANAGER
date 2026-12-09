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
  configured,
  merchant,
}: {
  planCode: string;
  planName: string;
  priceLabel: string;
  priceCents: number;
  configured: boolean;
  merchant: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay(_details: LiquidPayDetails) {
    setError(null);
    if (!configured) {
      // Sem Stripe, o checkout é apenas visual: a ativação acontece pelo botão demo abaixo.
      await new Promise((resolve) => setTimeout(resolve, 1100));
      return { demo: true };
    }

    const response = await fetch("/api/billing/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planCode, returnTo: "/pagamento" }),
    });
    const payload = await response.json();
    if (!response.ok || !payload.url) throw new Error(payload.error ?? "Não foi possível iniciar o pagamento.");
    window.location.assign(payload.url);
    return { redirected: true };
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
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Plano selecionado</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">{planName} <span className="text-base text-muted-foreground">{priceLabel}</span></p>
        </div>
        <Badge variant={configured ? "success" : "warning"}>
          {configured ? "Pagamento seguro" : "Modo demonstração"}
        </Badge>
      </div>

      <Card className="atm-surface overflow-hidden">
        <CardContent className="flex flex-col items-center gap-4 p-4 sm:p-6">
          <LiquidCheckout
            amount={priceCents / 100}
            currency="BRL"
            locale="pt-BR"
            merchant={merchant}
            tone="dark"
            onPay={pay}
            note={configured ? "Pagamento processado pelo Stripe" : "Checkout visual · nenhuma cobrança é feita"}
          />
        </CardContent>
      </Card>

      {error && <Alert variant="destructive" role="alert">{error}</Alert>}

      <div className="flex flex-col items-center gap-2">
        <Button variant="outline" onClick={() => void enterDemo()} disabled={loading} className="w-full sm:w-auto">
          {loading ? <Loader2 aria-hidden className="animate-spin" /> : <ArrowRight aria-hidden />}
          Entrar demo (sem cobrança)
        </Button>
        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          A opção demo libera os limites do plano {planName} apenas para demonstração, sem pagamento.
        </p>
      </div>
    </div>
  );
}

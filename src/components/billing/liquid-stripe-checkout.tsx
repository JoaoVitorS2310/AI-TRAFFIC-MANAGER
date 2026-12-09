"use client";

import { useEffect, useState, type FormEvent } from "react";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { CardCvcElement, CardExpiryElement, CardNumberElement, Elements, useElements, useStripe } from "@stripe/react-stripe-js";
import { Loader2, Lock } from "lucide-react";
import { WaterCard } from "@/components/ui/liquid-glass-checkout";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

const elementStyle = {
  base: { fontSize: "16px", fontFamily: "inherit", color: "#eef4ff", "::placeholder": { color: "#93a6c6" } },
  invalid: { color: "#ff6b6b" },
};

function LiquidForm({
  amountCents,
  merchant,
  planCode,
  cycle,
  onSuccess,
}: {
  amountCents: number;
  merchant: string;
  planCode: string;
  cycle: "monthly" | "annual";
  onSuccess: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focus, setFocus] = useState<"number" | "expiry" | "cvc">("number");

  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(amountCents / 100);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return;
    const number = elements.getElement(CardNumberElement);
    if (!number) return;

    setLoading(true);
    setError(null);
    try {
      const paymentMethod = await stripe.createPaymentMethod({
        type: "card",
        card: number,
        billing_details: { name: name.trim() || undefined },
      });
      if (paymentMethod.error) throw new Error(paymentMethod.error.message ?? "Cartão recusado.");
      if (!paymentMethod.paymentMethod) throw new Error("Não foi possível tokenizar o cartão.");

      const response = await fetch("/api/billing/checkout/liquid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentMethodId: paymentMethod.paymentMethod.id,
          planCode,
          cycle,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Pagamento recusado.");

      if (payload.requiresAction && payload.clientSecret) {
        const confirmation = await stripe.confirmCardPayment(payload.clientSecret, {
          payment_method: paymentMethod.paymentMethod.id,
        });
        if (confirmation.error) throw new Error(confirmation.error.message ?? "Confirmação recusada.");
      }

      onSuccess();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível concluir o pagamento.");
    } finally {
      setLoading(false);
    }
  }

  const fieldClass = (active: "number" | "expiry" | "cvc") =>
    cn(
      "flex h-14 items-center rounded-xl border bg-muted px-4 transition-colors",
      focus === active ? "border-primary" : "border-border",
    );

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-8">
      <div className="hidden shrink-0 lg:block">
        <WaterCard
          theme="deep"
          number="•••• •••• •••• ••••"
          name={name || "Seu nome"}
          expiry="MM/YY"
          cvc="•••"
          brand=""
          level={0.42}
          width={320}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">Pagar para</p>
            <p className="truncate font-medium">{merchant}</p>
          </div>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">{brl}</p>
        </div>

        <label className="flex flex-col gap-1.5 text-sm">
          Nome no cartão
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Como está no cartão"
            autoComplete="cc-name"
            className="h-14 rounded-xl border border-border bg-muted px-4 text-foreground outline-none focus:border-primary"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          Número do cartão
          <span className={fieldClass("number")} onFocus={() => setFocus("number")}>
            <CardNumberElement options={{ style: elementStyle }} />
          </span>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5 text-sm">
            Validade
            <span className={fieldClass("expiry")} onFocus={() => setFocus("expiry")}>
              <CardExpiryElement options={{ style: elementStyle }} />
            </span>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            CVC
            <span className={fieldClass("cvc")} onFocus={() => setFocus("cvc")}>
              <CardCvcElement options={{ style: elementStyle }} />
            </span>
          </label>
        </div>

        {error && <Alert variant="destructive" role="alert">{error}</Alert>}

        <Button type="submit" size="lg" className="w-full" disabled={!stripe || loading}>
          {loading ? <Loader2 aria-hidden className="animate-spin" /> : <Lock aria-hidden className="size-4" />}
          Pagar {brl}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Cartão tokenizado pelo Stripe · {cycle === "annual" ? "cobrança anual única" : "cobrança mensal"}
        </p>
      </div>
    </form>
  );
}

export function LiquidStripeCheckout(props: {
  amountCents: number;
  merchant: string;
  planCode: string;
  cycle: "monthly" | "annual";
  publishableKey: string;
  onSuccess: () => void;
}) {
  const [stripe, setStripe] = useState<Stripe | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadStripe(props.publishableKey).then((loaded) => {
      if (!active) return;
      if (!loaded) setError("Não foi possível carregar o Stripe.");
      else setStripe(loaded);
    });
    return () => { active = false; };
  }, [props.publishableKey]);

  if (error) return <Alert variant="destructive" role="alert">{error}</Alert>;
  if (!stripe) {
    return (
      <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 aria-hidden className="size-5 animate-spin" /> Carregando checkout seguro...
      </div>
    );
  }

  return (
    <Elements stripe={stripe}>
      <LiquidForm {...props} />
    </Elements>
  );
}

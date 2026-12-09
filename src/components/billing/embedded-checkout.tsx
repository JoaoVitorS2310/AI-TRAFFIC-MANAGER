"use client";

import { useEffect, useState } from "react";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { CreditCard, Loader2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";

export function EmbeddedCheckoutPanel({
  planCode,
  cycle,
  publishableKey,
}: {
  planCode: string;
  cycle: "monthly" | "annual";
  publishableKey: string;
}) {
  const [stripe, setStripe] = useState<Stripe | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function start() {
      try {
        const loaded = await loadStripe(publishableKey);
        if (!active) return;
        if (!loaded) throw new Error("Não foi possível carregar o Stripe.");
        setStripe(loaded);

        const response = await fetch("/api/billing/checkout/embedded", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ planCode, cycle, returnTo: "/pagamento" }),
        });
        const payload = await response.json();
        if (!response.ok || !payload.clientSecret) {
          throw new Error(payload.error ?? "Não foi possível iniciar o pagamento.");
        }
        if (active) setClientSecret(payload.clientSecret);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Não foi possível carregar o pagamento.");
      }
    }
    if (publishableKey) void start();
    return () => { active = false; };
  }, [planCode, cycle, publishableKey]);

  if (!publishableKey) {
    return (
      <Alert variant="warning">
        O checkout incorporado precisa da chave pública do Stripe (<code>NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY</code>, começa com <code>pk_test_</code>). Ela é pública e vai no front; configure-a no ambiente e reinicie o servidor.
      </Alert>
    );
  }

  if (error) return <Alert variant="destructive" role="alert">{error}</Alert>;

  if (!stripe || !clientSecret) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
        <Loader2 aria-hidden className="size-6 animate-spin text-primary" />
        Preparando o pagamento seguro...
      </div>
    );
  }

  return (
    <EmbeddedCheckoutProvider stripe={stripe} options={{ clientSecret }}>
      <EmbeddedCheckout />
    </EmbeddedCheckoutProvider>
  );
}

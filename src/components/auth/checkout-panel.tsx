"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LiquidCheckout, type LiquidPayDetails } from "@/components/ui/liquid-glass-checkout";
import { HolderCard, HolderFields, type HolderField, type HolderValues } from "@/components/auth/holder-card";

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
  mpPublicKey = "",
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
  provider?: "stripe" | "pagarme" | "mercadopago" | "asaas";
  pagarmePublicKey?: string;
  mpPublicKey?: string;
  initialCycle?: "monthly" | "annual";
}) {
  const router = useRouter();
  const [cycle, setCycle] = useState<"monthly" | "annual">(initialCycle);
  const [autoRenew, setAutoRenew] = useState(true);
  const [cpf, setCpf] = useState("");
  const [cep, setCep] = useState("");
  const [addressNumber, setAddressNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const money = (cents: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
  const holderFields: HolderField[] =
    provider === "asaas"
      ? ["cpf", "cep", "addressNumber", "phone"]
      : provider === "mercadopago"
        ? ["cpf"]
        : [];
  const holderValues: HolderValues = { cpf, cep, addressNumber, phone };
  const setHolderField = (field: HolderField, value: string) => {
    if (field === "cpf") setCpf(value);
    else if (field === "cep") setCep(value);
    else if (field === "addressNumber") setAddressNumber(value);
    else setPhone(value);
  };

  async function loadMercadoPago(publicKey: string) {
    const w = window as unknown as {
      MercadoPago?: new (key: string) => { createCardToken: (data: Record<string, unknown>) => Promise<{ id?: string; error?: unknown }> };
    };
    if (!w.MercadoPago) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://sdk.mercadopago.com/js/v2";
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Não foi possível carregar o SDK do Mercado Pago."));
        document.head.appendChild(script);
      });
    }
    if (!w.MercadoPago) throw new Error("SDK do Mercado Pago indisponível.");
    return new w.MercadoPago(publicKey);
  }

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

    if (provider === "asaas") {
      const digits = (value: string) => value.replace(/\D/g, "");
      if (digits(cpf).length !== 11) throw new Error("Informe o CPF do titular.");
      if (digits(cep).length !== 8) throw new Error("Informe um CEP válido.");
      if (!addressNumber.trim()) throw new Error("Informe o número do endereço.");
      if (digits(phone).length < 10) throw new Error("Informe um telefone com DDD.");

      const response = await fetch("/api/billing/asaas/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planCode,
          cycle,
          autoRenew,
          number: details.number,
          holderName: details.name,
          expiryMonth: String(month).padStart(2, "0"),
          expiryYear: String(year),
          cvc: details.cvc,
          holder: {
            cpfCnpj: digits(cpf),
            postalCode: digits(cep),
            addressNumber: addressNumber.trim(),
            phone: digits(phone),
          },
        }),
      });
      payload = await response.json();
    } else if (provider === "mercadopago") {
      if (!mpPublicKey) throw new Error("MP_PUBLIC_KEY não configurada.");
      if (cpf.replace(/\D/g, "").length !== 11) throw new Error("Informe um CPF válido para o cartão.");
      const mp = await loadMercadoPago(mpPublicKey);
      const token = await mp.createCardToken({
        cardNumber: details.number.replace(/\D/g, ""),
        cardholderName: details.name,
        expirationMonth: Number(mm),
        expirationYear: Number(yy),
        securityCode: details.cvc,
        identificationType: "CPF",
        identificationNumber: cpf.replace(/\D/g, ""),
      });
      if (!token.id) throw new Error("Não foi possível tokenizar o cartão.");
      const response = await fetch("/api/billing/mercadopago/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.id, planCode, cycle }),
      });
      payload = await response.json();
    } else if (provider === "pagarme") {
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
          {cycle === "monthly" && (
            <button
              type="button"
              aria-pressed={autoRenew}
              onClick={() => setAutoRenew((value) => !value)}
              className={`mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all hover:-translate-y-px ${
                autoRenew
                  ? "border-primary/40 bg-primary-soft text-primary"
                  : "border-border bg-muted text-muted-foreground"
              }`}
            >
              <span className={`flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${autoRenew ? "bg-primary" : "bg-muted-foreground/40"}`}>
                <span className={`size-3 rounded-full bg-white shadow-sm transition-transform ${autoRenew ? "translate-x-3" : ""}`} />
              </span>
              Cobrança recorrente {autoRenew ? "ativada" : "desativada"}
            </button>
          )}
          {cycle === "monthly" ? (
            <p className="text-muted-foreground">{money(priceCents)} por mês</p>
          ) : (
            <div className="text-left">
              <p className="font-semibold text-primary">
                Economize {annualDiscountPercent}% · {money(priceCents * 12 - annualPriceCents)}
              </p>
              <p className="text-muted-foreground">
                12 parcelas de {money(Math.round(annualPriceCents / 12))} · total {money(annualPriceCents)} · fidelidade de 12 meses
              </p>
            </div>
          )}
        </div>
      </div>

      <Card className="atm-surface overflow-hidden">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col items-center gap-4">
            <LiquidCheckout
              beforeCard={(helpers) => <HolderCard values={holderValues} width={helpers.width} />}
              beforeForm={(helpers) => (
                <HolderFields fields={holderFields} values={holderValues} onChange={setHolderField} helpers={helpers} />
              )}
              amount={(cycle === "annual" ? Math.round(annualPriceCents / 12) : priceCents) / 100}
              currency="BRL"
              locale="pt-BR"
              merchant={merchant}
              tone="dark"
              layout="form"
              onPay={configured ? gatewayPay : demoPay}
              note={configured
                ? `Cartão tokenizado pelo ${provider === "pagarme" ? "Pagar.me" : provider === "mercadopago" ? "Mercado Pago" : provider === "asaas" ? "Asaas" : "Stripe"} · ${cycle === "annual" ? `12 parcelas de ${money(Math.round(annualPriceCents / 12))} · total ${money(annualPriceCents)} · fidelidade de 12 meses` : "cobrança mensal"}`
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

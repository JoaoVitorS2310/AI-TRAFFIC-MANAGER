"use client";

import { useEffect, useState } from "react";
import { Check, CreditCard, QrCode } from "lucide-react";
import { LiquidCheckout, type LiquidPayDetails, type LiquidWalletCard } from "@/components/ui/liquid-glass-checkout";
import { Tabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plans/catalog";
import { cn } from "@/lib/utils";

/** Cartões de exemplo usados no layout compacto (estilo carteira) em telas estreitas. */
const DEMO_CARDS: LiquidWalletCard[] = [
  { id: "visa", label: "Visa de teste", theme: "sky", brand: "VISA", last4: "4242", holder: "Cliente ATM", expiry: "12/29" },
  { id: "master", label: "Mastercard de teste", theme: "glass", brand: "Mastercard", last4: "4444", holder: "Cliente ATM", expiry: "08/28" },
  { id: "amex", label: "Amex de teste", theme: "deep", brand: "AMEX", last4: "0005", holder: "Cliente ATM", expiry: "03/30" },
];

export function PaymentsPanel({ organizationName = "AI Traffic Manager" }: { organizationName?: string }) {
  const [tone, setTone] = useState<"light" | "dark">("light");

  // Mantém o checkout no mesmo tema do app (classe .dark no <html>).
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setTone(root.classList.contains("dark") ? "dark" : "light");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return (
    <Tabs
      defaultValue="card"
      items={[
        {
          value: "card",
          label: "Cartão de crédito",
          content: <CardCheckout merchant={organizationName} tone={tone} />,
        },
        {
          value: "pix",
          label: "PIX",
          content: <PixPlaceholder />,
        },
      ]}
    />
  );
}

function CardCheckout({ merchant, tone }: { merchant: string; tone: "light" | "dark" }) {
  const [planCode, setPlanCode] = useState<string>(PLANS[0].code);
  const plan = PLANS.find((item) => item.code === planCode) ?? PLANS[0];

  async function handlePay(_details: LiquidPayDetails) {
    // TODO: trocar por POST à API de pagamentos quando a integração estiver disponível.
    // Por enquanto apenas simula o processamento para demonstrar a animação; nenhuma cobrança é feita.
    await new Promise((resolve) => setTimeout(resolve, 1200));
    return { demo: true, plan: plan.code };
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-sm font-medium">Escolha o plano</p>
        <p className="mt-1 text-xs text-muted-foreground">Os valores abaixo vêm do catálogo de assinaturas, em reais.</p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Plano para pagamento">
          {PLANS.map((item) => {
            const active = item.code === plan.code;
            return (
              <Button
                key={item.code}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                aria-pressed={active}
                onClick={() => setPlanCode(item.code)}
              >
                {active && <Check aria-hidden className="size-3" />}
                {item.name} <span className={cn("tabular-nums", active ? "opacity-80" : "text-muted-foreground")}>{item.priceLabel}</span>
              </Button>
            );
          })}
        </div>
      </div>

      <div className="atm-surface flex justify-center overflow-hidden rounded-xl border border-border p-3 sm:p-6">
        <LiquidCheckout
          amount={plan.priceCents / 100}
          currency="BRL"
          locale="pt-BR"
          merchant={merchant}
          tone={tone}
          onPay={handlePay}
          cards={DEMO_CARDS}
          note="Demonstração visual · nenhuma cobrança será feita"
        />
      </div>

      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <CreditCard aria-hidden className="mt-0.5 size-3.5 shrink-0" />
        O checkout é uma demonstração interativa: formatação, bandeira, validação e animação funcionam, mas o pagamento real depende da API que será conectada depois.
      </p>
    </div>
  );
}

function PixPlaceholder() {
  return (
    <div className="atm-surface flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-8 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary">
        <QrCode aria-hidden className="size-5" />
      </span>
      <div>
        <h3 className="text-sm font-semibold">PIX em preparação</h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Esta aba ficará disponível assim que a API de pagamentos for conectada. Nenhuma cobrança é feita nesta demonstração.
        </p>
      </div>
    </div>
  );
}

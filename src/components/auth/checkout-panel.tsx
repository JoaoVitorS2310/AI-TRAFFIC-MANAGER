"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function CheckoutPanel({
  planCode,
  planName,
  priceLabel,
  configured,
}: {
  planCode: string;
  planName: string;
  priceLabel: string;
  configured: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    setError(null);
    setLoading(true);
    try {
      const path = configured ? "/api/billing/checkout" : "/api/billing/plan";
      const response = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          configured
            ? { planCode, returnTo: "/pagamento" }
            : { planCode },
        ),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível concluir o pagamento.");
      if (payload.url) {
        window.location.assign(payload.url);
        return;
      }
      router.replace("/dashboard?checkout=success");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível concluir o pagamento.");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Card className="atm-surface">
        <CardContent className="flex flex-col gap-4 p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Plano selecionado</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight">{planName}</p>
            </div>
            <Badge variant={configured ? "success" : "warning"}>
              {configured ? "Pagamento seguro" : "Modo demonstração"}
            </Badge>
          </div>
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{priceLabel}</p>
          <div className="atm-hairline" />
          <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
            <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
            {configured
              ? "Você será levado ao checkout seguro do Stripe. O acesso é liberado quando o pagamento for confirmado pelo webhook."
              : "Sem a chave do Stripe configurada, nenhuma cobrança é feita. A ativação abaixo apenas libera os limites do plano para demonstração."}
          </p>
          {error && <Alert variant="destructive" role="alert">{error}</Alert>}
          <Button size="lg" className="w-full" onClick={() => void pay()} disabled={loading}>
            {loading ? <Loader2 aria-hidden className="animate-spin" /> : configured ? <CreditCard aria-hidden /> : <ArrowRight aria-hidden />}
            {configured ? `Pagar ${priceLabel} com Stripe` : "Ativar plano (demonstração)"}
          </Button>
        </CardContent>
      </Card>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Nenhuma cobrança é realizada nesta página. Pagamentos reais acontecem apenas no checkout do Stripe, em BRL.
      </p>
    </div>
  );
}

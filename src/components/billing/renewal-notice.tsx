"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BellRing, X } from "lucide-react";

type SubscriptionInfo = {
  status: string;
  billingCycle: string;
  autoRenew: boolean;
  currentPeriodEnd: string | null;
  commitmentEnd: string | null;
};

export function RenewalNotice() {
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const response = await fetch("/api/billing/subscription", { cache: "no-store" });
        if (!response.ok) return;
        const payload = (await response.json()) as { subscription?: SubscriptionInfo };
        const subscription = payload.subscription;
        if (!subscription || !mounted) return;

        if (subscription.status !== "ACTIVE" && subscription.status !== "TRIALING") return;
        const annual = subscription.billingCycle === "ANNUAL";
        if (!annual && subscription.autoRenew) return;

        const end = annual ? subscription.commitmentEnd : subscription.currentPeriodEnd;
        if (!end) return;
        const days = Math.ceil((new Date(end).getTime() - Date.now()) / (24 * 60 * 60 * 1000));
        if (days < 0 || days > 7) return;

        setNotice({
          title: annual ? "Seu plano anual está chegando ao fim" : "Sua mensalidade vence em breve",
          body: annual
            ? `Faltam ${days} dia(s) para terminar os 12 meses. Regularize para continuar com todos os recursos.`
            : `Faltam ${days} dia(s) para o fim do período pago. Regularize para não perder o acesso.`,
        });
      } catch {
        // A notificação é informativa; falha silenciosa não interrompe o painel.
      }
    }
    void load();
    return () => { mounted = false; };
  }, []);

  if (!notice || dismissed) return null;

  return (
    <div className="atm-state-in fixed bottom-5 right-5 z-50 w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-primary/30 bg-card/95 p-4 shadow-2xl backdrop-blur">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <BellRing aria-hidden className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{notice.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{notice.body}</p>
          <Link
            href="/regularizar"
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-transform hover:-translate-y-px"
          >
            Regularizar <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Fechar aviso"
          className="rounded-lg p-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}

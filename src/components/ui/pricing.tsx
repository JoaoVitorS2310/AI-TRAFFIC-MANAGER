"use client";

import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Check, Star } from "lucide-react";
import Link from "next/link";
import { useState, useRef } from "react";
import confetti from "canvas-confetti";
import NumberFlow from "@number-flow/react";

interface PricingPlan {
  name: string;
  price: string;
  yearlyPrice: string;
  annualDiscountPercent?: number;
  period: string;
  /** Destino quando o ciclo anual está selecionado (valor e cobrança diferentes). */
  annualHref?: string;
  features: string[];
  description: string;
  buttonText: string;
  href: string;
  isPopular: boolean;
}

interface PricingProps {
  plans: PricingPlan[];
  title?: string;
  description?: string;
  /** Usuário já autenticado vai direto para o pagamento do plano escolhido. */
  authenticated?: boolean;
  checkoutConfigured?: boolean;
}

const brl = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

export function Pricing({
  plans,
  authenticated = false,
  checkoutConfigured = false,
  title = "Planos simples e transparentes",
  description = "Escolha o plano que acompanha o tamanho da sua operação.\nTodos incluem acesso à plataforma, análise de tráfego e suporte.",
}: PricingProps) {
  const [isMonthly, setIsMonthly] = useState(true);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const switchRef = useRef<HTMLButtonElement>(null);

  const handleToggle = (checked: boolean) => {
    setIsMonthly(!checked);
    if (checked && switchRef.current) {
      const rect = switchRef.current.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;

      confetti({
        particleCount: 50,
        spread: 60,
        origin: {
          x: x / window.innerWidth,
          y: y / window.innerHeight,
        },
        colors: ["#0b63d6", "#38bdf8", "#00a6c7", "#8fd3ff"],
        ticks: 200,
        gravity: 1.2,
        decay: 0.94,
        startVelocity: 30,
        shapes: ["circle"],
      });
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-14">
      <style>{`.ttl-price-only button[role="switch"],.ttl-price-slot button[role="switch"]{background:#c9d6e4 !important}.ttl-price-only button[role="switch"][data-state="checked"],.ttl-price-slot button[role="switch"][data-state="checked"]{background:#0b63d6 !important}.ttl-price-only button[role="switch"] span,.ttl-price-slot button[role="switch"] span{background:#fff !important}`}</style>
      <div className="mb-12 space-y-4 text-center">
        <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
          {title}
        </h2>
        <p className="text-lg whitespace-pre-line text-[var(--ttl-muted)]">
          {description}
        </p>
      </div>

      <div className="mb-10 flex flex-col items-center gap-2">
        <div className="flex items-center gap-3">
          <span className={cn("whitespace-nowrap text-sm font-semibold", isMonthly ? "text-[var(--ttl-accent)]" : "text-[var(--ttl-muted)]")}>Mensal</span>
          <label className="relative inline-flex cursor-pointer items-center">
            <Label>
              <Switch
                ref={switchRef}
                checked={!isMonthly}
                onCheckedChange={handleToggle}
                className="relative"
              />
            </Label>
          </label>
          <span className={cn("whitespace-nowrap text-sm font-semibold", !isMonthly ? "text-[var(--ttl-accent)]" : "text-[var(--ttl-muted)]")}>Anual</span>
        </div>
        <span className="text-center text-xs text-[var(--ttl-muted)]">12 parcelas mensais com desconto · fidelidade de 12 meses</span>
      </div>

      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan, index) => (
          <motion.div
            key={index}
            initial={isDesktop ? { y: 24, opacity: 0 } : false}
            whileInView={isDesktop ? { y: 0, opacity: 1 } : undefined}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: "easeOut", delay: index * 0.08 }}
            className={cn(
              "relative flex min-w-0 flex-col rounded-3xl border bg-[var(--ttl-paper)] p-6 text-center shadow-[0_18px_40px_-24px_rgb(3_18_37/0.55)] transition-[border-color,box-shadow,transform] duration-300",
              plan.isPopular
                ? "border-[var(--ttl-accent)] ring-1 ring-[var(--ttl-accent)]/25 lg:-translate-y-1"
                : "border-[var(--ttl-rule)]",
            )}
          >
            {plan.isPopular && (
              <div className="atm-brand-gradient absolute right-0 top-0 flex items-center rounded-bl-2xl rounded-tr-3xl px-3 py-1">
                <Star className="h-4 w-4 fill-current text-[var(--ttl-accent-ink)]" />
                <span className="ml-1 font-sans font-semibold text-[var(--ttl-accent-ink)]">
                  Mais escolhido
                </span>
              </div>
            )}
            <div className="flex flex-1 flex-col">
              <p className="text-base font-semibold text-[var(--ttl-muted)]">
                {plan.name}
              </p>
              {!isMonthly && plan.annualDiscountPercent ? (
                <div className="mt-3 rounded-xl bg-[var(--ttl-lilac)] p-3 text-left">
                  <span className="inline-flex rounded-full bg-[var(--ttl-accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ttl-accent-ink)]">
                    Economize {plan.annualDiscountPercent}%
                  </span>
                  <p className="mt-2 text-xs text-[var(--ttl-muted)] line-through">
                    12 meses avulso: {brl(Number(plan.price) * 12)}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[var(--ttl-accent)]">
                    Você economiza {brl(Number(plan.price) * 12 - Number(plan.yearlyPrice))}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ttl-muted)]">
                    12 parcelas de {brl(Number(plan.yearlyPrice) / 12)}/mês · total {brl(Number(plan.yearlyPrice))}
                  </p>
                </div>
              ) : null}
              <div className="mt-6 flex items-center justify-center gap-x-2">
                <span className="atm-numeric text-[2rem] font-bold tracking-tight text-[var(--ttl-ink)] sm:text-4xl">
                  <NumberFlow
                    value={Number(isMonthly ? plan.price : Number(plan.yearlyPrice) / 12)}
                    locales="pt-BR"
                    format={{
                      style: "currency",
                      currency: "BRL",
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }}
                    transformTiming={{
                      duration: 500,
                      easing: "ease-out",
                    }}
                    willChange
                    className="tabular-nums"
                  />
                </span>
                {plan.period !== "Next 3 months" && (
                  <span className="whitespace-nowrap text-sm font-semibold leading-6 tracking-wide text-[var(--ttl-muted)]">
                    / mês
                  </span>
                )}
              </div>

              <p className="text-xs leading-5 text-[var(--ttl-muted)]">
                {isMonthly
                  ? "cobrança mensal · sem fidelidade"
                  : `12 parcelas mensais · fidelidade de 12 meses${plan.annualDiscountPercent ? ` · ${plan.annualDiscountPercent}% de desconto` : ""}`}
              </p>

              <ul className="mt-5 flex flex-col gap-2">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Check className="mt-1 h-4 w-4 flex-shrink-0 text-[var(--ttl-accent)]" />
                    <span className="text-left text-[var(--ttl-ink)]">{feature}</span>
                  </li>
                ))}
              </ul>

              <hr className="my-4 w-full" />

              <Link
                href={
                  !isMonthly && plan.annualHref
                    ? plan.annualHref
                    : authenticated
                      ? plan.href.replace("/cadastro?", "/pagamento?")
                      : plan.href
                }
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "w-full text-base font-semibold",
                )}
              >
                {!checkoutConfigured
                  ? "Testar plano (demo)"
                  : isMonthly
                    ? plan.buttonText
                    : "Assinar anual"}
              </Link>
              {!checkoutConfigured && (
                <p className="mt-2 text-xs leading-5 text-[var(--ttl-accent)]">
                  Sem gateway configurado: nenhuma cobrança é feita.
                </p>
              )}
              <p className="mt-6 text-xs leading-5 text-[var(--ttl-muted)]">
                {plan.description}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

"use client";

import NumberFlow from "@number-flow/react";
import { useReducedMotion } from "framer-motion";
import { Check, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/** Superfície em camadas: profundidade por cor, nunca por sombra pesada. */
export function PremiumSurface({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-6 shadow-[var(--atm-shadow-sm)] sm:p-8",
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

/** Número que conta ao entrar, com o valor correto em reais (não centavos). */
export function AnimatedMetric({
  value,
  money = false,
  className,
}: {
  value: number;
  money?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <span className={cn("atm-numeric tabular-nums", className)}>
      <NumberFlow
        value={money ? value / 100 : value}
        locales="pt-BR"
        format={money ? { style: "currency", currency: "BRL" } : { maximumFractionDigits: 0 }}
        transformTiming={{ duration: reduced ? 0 : 420, easing: "ease-out" }}
        spinTiming={{ duration: reduced ? 0 : 420, easing: "ease-out" }}
      />
    </span>
  );
}

/** Selo reservado para tudo que vem da IA. */
export function AiBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ai-soft)] px-2.5 py-1 text-xs font-medium text-[var(--ai-text)] ring-1 ring-inset ring-[var(--ai)]/20">
      <Sparkles aria-hidden className="size-3.5" />
      {children}
    </span>
  );
}

/** Próxima ação inequívoca: um único destino por tela. */
export function NextAction({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[transform,filter] duration-[var(--motion-micro)] hover:-translate-y-px hover:brightness-110 active:translate-y-0 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={current}
      aria-valuetext={`Pergunta ${current} de ${total}`}
      className="flex items-center gap-1.5"
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          aria-hidden
          className={cn(
            "h-1.5 rounded-full transition-[width,background-color] duration-[var(--motion-screen)]",
            index + 1 === current ? "w-8 bg-primary" : index + 1 < current ? "w-4 bg-primary/60" : "w-4 bg-border",
          )}
        />
      ))}
    </div>
  );
}

/** Ilustração própria para estados vazios: água em movimento, sem clichê. */
export function EmptyIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 90" role="img" aria-label="Água em movimento" className={cn("h-20 w-28", className)}>
      <path d="M10 58c14-12 28-12 42 0s28 12 42 0 16-8 16-8" fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" opacity=".45" />
      <path d="M10 72c14-12 28-12 42 0s28 12 42 0 16-8 16-8" fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" opacity=".25" />
      <path d="M34 38c8-14 26-18 44-10l14-10 2 16 14 8-18 6c-16 8-38 4-48-6Z" fill="var(--primary)" opacity=".18" />
    </svg>
  );
}

/** Confirmação animada após conectar/pagar — nunca em ação séria de risco. */
export function SuccessCheck({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium text-primary">
      <span className="premium-check flex size-6 items-center justify-center rounded-full bg-primary/15">
        <Check aria-hidden className="size-4" />
      </span>
      {label}
    </span>
  );
}

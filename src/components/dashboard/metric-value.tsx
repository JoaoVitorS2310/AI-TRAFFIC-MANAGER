"use client";

import { useEffect, useState } from "react";
import NumberFlow from "@number-flow/react";
import { useReducedMotion } from "framer-motion";
import { formatCents, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export type MetricValueKind = "currency" | "count";

/**
 * Número de métrica. Anima uma única vez, na montagem (600ms), do zero até o
 * valor real; com movimento reduzido, ou sem JavaScript, mostra o valor direto.
 * `null` significa "não há dado real" e é sempre renderizado como "—".
 */
export function MetricValue({
  value,
  kind,
  className,
}: {
  /** Centavos quando kind="currency"; contagem quando kind="count". */
  value: number | null;
  kind: MetricValueKind;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [animatedValue, setAnimatedValue] = useState<number | null>(null);

  useEffect(() => {
    if (value === null) {
      setAnimatedValue(null);
      return;
    }
    if (reduced) {
      setAnimatedValue(value);
      return;
    }
    // Monta em zero e, no quadro seguinte, vai ao valor real: a contagem
    // acontece uma vez por montagem, nunca em re-renderização.
    setAnimatedValue(0);
    const frame = requestAnimationFrame(() => setAnimatedValue(value));
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  if (value === null) {
    return (
      <span className={cn("inline-block", className)}>
        <span aria-hidden>—</span>
        <span className="sr-only">Ainda sem dados</span>
      </span>
    );
  }

  // Servidor e primeira renderização: texto estático, sem piscar zero.
  if (reduced || animatedValue === null) {
    return <span className={cn("tabular-nums", className)}>{staticLabel(value, kind)}</span>;
  }

  return (
    <span className={cn("inline-flex tabular-nums", className)}>
      <span aria-hidden>
        <NumberFlow
          value={kind === "currency" ? animatedValue / 100 : animatedValue}
          locales="pt-BR"
          format={
            kind === "currency"
              ? { style: "currency", currency: "BRL" }
              : { maximumFractionDigits: 0 }
          }
          respectMotionPreference
          transformTiming={{ duration: 600, easing: "ease-out" }}
          spinTiming={{ duration: 600, easing: "ease-out" }}
          opacityTiming={{ duration: 280, easing: "ease-out" }}
        />
      </span>
      <span className="sr-only">{staticLabel(value, kind)}</span>
    </span>
  );
}

function staticLabel(value: number, kind: MetricValueKind) {
  return kind === "currency" ? formatCents(value) : formatNumber(value);
}

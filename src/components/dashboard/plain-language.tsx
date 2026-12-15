"use client";

import { useId, type CSSProperties, type ReactNode } from "react";

/** Termos técnicos explicados em uma frase, usados pelo componente <Term>. */
export const GLOSSARY = {
  investimento: "Todo o dinheiro gasto nos anúncios durante o período.",
  conversas: "Pessoas que chamaram você depois de ver o anúncio.",
  leads: "Pessoas que entraram em contato depois de ver o anúncio. É o mesmo que conversas.",
  "custo por conversa": "Quanto você gastou, em média, para receber cada chamada.",
  CPL: "Custo por lead: o mesmo que custo por conversa. Quanto custou cada pessoa que chamou você.",
  CTR: "De cada 100 pessoas que viram o anúncio, quantas clicaram.",
  CPM: "Quanto custa para mostrar o anúncio a mil pessoas.",
  impressões: "Quantas vezes o anúncio apareceu para alguém.",
  cliques: "Quantas pessoas tocaram no anúncio.",
  "conjunto de anúncios": "Um grupo de anúncios com o mesmo público e orçamento.",
  criativo: "O vídeo, a imagem ou o texto que a pessoa vê no anúncio.",
  "período anterior": "Os 30 dias antes do recorte que você está vendo.",
} as const;

export type GlossaryTerm = keyof typeof GLOSSARY;

/** Termo técnico com explicação curta ao focar ou passar o mouse. */
export function Term({ term, children }: { term: GlossaryTerm; children?: ReactNode }) {
  const id = useId();
  return (
    <span className="relative inline-flex">
      {/* Não é botão: o termo é texto explicado. Um botão aqui quebra
          cabeçalhos clicáveis (button dentro de button) e a hidratação. */}
      <span
        tabIndex={0}
        aria-describedby={id}
        className="peer cursor-help rounded-sm decoration-primary/60 underline decoration-dotted underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {children ?? term}
      </span>
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-[var(--z-toast)] w-max max-w-60 -translate-x-1/2 rounded-lg border border-border bg-popover px-3 py-2 text-left text-xs font-normal leading-relaxed text-popover-foreground opacity-0 shadow-[var(--atm-shadow-md)] transition-opacity peer-hover:opacity-100 peer-focus-visible:opacity-100"
      >
        {GLOSSARY[term]}
      </span>
    </span>
  );
}

export type StatusTone = "good" | "warn" | "bad";

/** Semáforo a partir da variação do custo por conversa. */
export function statusFromVariation(cplPct: number): {
  tone: StatusTone;
  label: string;
  explanation: string;
} {
  if (cplPct <= -3) {
    return {
      tone: "good",
      label: "Bom",
      explanation: "Cada conversa ficou mais barata que no período anterior.",
    };
  }
  if (cplPct >= 5) {
    return {
      tone: "bad",
      label: "Melhorar",
      explanation: "Cada conversa ficou mais cara que no período anterior.",
    };
  }
  return {
    tone: "warn",
    label: "Atenção",
    explanation: "O custo por conversa ficou quase igual ao do período anterior.",
  };
}

/** Variação em linguagem humana, sem símbolos ou jargão. */
export function explainVariation(pct: number, lowerIsBetter: boolean): string {
  const rounded = Math.abs(Math.round(pct));
  if (rounded === 0) return "Praticamente igual ao período anterior";
  const improved = lowerIsBetter ? pct < 0 : pct > 0;
  const direction = lowerIsBetter
    ? improved
      ? "mais barato"
      : "mais caro"
    : improved
      ? "a mais"
      : "a menos";
  return `${rounded}% ${direction} que no período anterior`;
}

const toneClasses: Record<StatusTone, string> = {
  good: "bg-success-soft text-success ring-success/20",
  warn: "bg-warning-soft text-warning ring-warning/20",
  bad: "bg-destructive/10 text-destructive ring-destructive/20",
};

export function StatusBadge({ tone, label }: { tone: StatusTone; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${toneClasses[tone]}`}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

/**
 * Revelação progressiva: sem JavaScript o conteúdo já está visível; quando o
 * navegador suporta animation-timeline, a entrada acontece ao rolar. O CSS
 * existente (`@media prefers-reduced-motion`) desliga qualquer movimento.
 */
export function Reveal({
  children,
  index = 0,
  className,
}: {
  children: ReactNode;
  index?: number;
  className?: string;
}) {
  return (
    <div
      className={className ? `atm-reveal ${className}` : "atm-reveal"}
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

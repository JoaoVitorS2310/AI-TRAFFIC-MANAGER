import { cn } from "@/lib/utils";

/**
 * Entrada única do painel, feita em CSS: roda no primeiro paint, sem depender
 * de hidratação e sem deixar a página em branco se o JavaScript falhar.
 * `prefers-reduced-motion` desliga o movimento no globals.css.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  /** Segundos. Máximo prático: 0,24 (quatro blocos). */
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "header" | "article";
}) {
  return (
    <Tag
      className={cn("app-reveal", className)}
      style={delay > 0 ? { animationDelay: `${Math.round(delay * 1000)}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}

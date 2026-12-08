import { ViewTransition } from "react";

/**
 * Envolve o conteúdo de cada página (não do layout) para animar trocas de rota.
 * Os links usam transitionTypes={['nav-forward' | 'nav-back']}.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition
      enter={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}
      exit={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}

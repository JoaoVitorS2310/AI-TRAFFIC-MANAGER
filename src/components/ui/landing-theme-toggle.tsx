"use client";

import { useEffect, useState } from "react";
import { Moon, Sparkles, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

type Choice = "light" | "dark" | "midnight";
const KEY = "atm-theme";
const NEXT: Record<Choice, Choice> = { light: "dark", dark: "midnight", midnight: "light" };
const LABEL: Record<Choice, string> = {
  light: "Azul claro",
  dark: "Azul marinho",
  midnight: "Preto com azul claro",
};

/** Seletor visível na landing: alterna as três paletas aquáticas. */
export function LandingThemeToggle() {
  const [choice, setChoice] = useState<Choice>("light");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "light" || saved === "dark" || saved === "midnight") setChoice(saved);
    } catch {
      // Sem storage, mantém o padrão azul claro.
    }
  }, []);

  function cycle() {
    const next = NEXT[choice];
    setChoice(next);
    const root = document.documentElement;
    root.dataset.theme = next;
    root.classList.toggle("dark", next !== "light");
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Tema ainda muda nesta sessão.
    }
    document.cookie = `${KEY}=${next}; path=/; max-age=31536000; samesite=lax`;
    window.dispatchEvent(new CustomEvent("atm-theme-change"));
  }

  const Icon = choice === "light" ? Sun : choice === "midnight" ? Sparkles : Moon;

  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={`Tema ${LABEL[choice]}. Trocar para ${LABEL[NEXT[choice]]}.`}
      title={`Tema: ${LABEL[choice]} — clique para ${LABEL[NEXT[choice]]}`}
      className={cn(
        "fixed bottom-5 right-5 z-[var(--z-toast)] inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium shadow-[0_16px_40px_-20px_rgba(3,18,37,0.7)] backdrop-blur-xl transition-transform hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "border-[var(--ttl-rule)] bg-[var(--ttl-paper)] text-[var(--ttl-ink)]",
      )}
    >
      <Icon aria-hidden className="size-4" />
      <span className="hidden sm:inline">{LABEL[choice]}</span>
    </button>
  );
}

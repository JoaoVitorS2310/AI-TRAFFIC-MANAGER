"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "atm-theme";
const EVENT = "atm-theme-change";

type Choice = "light" | "dark";

function readChoice(): Choice {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // armazenamento bloqueado: cai para o tema renderizado pelo servidor
  }
  // Sem preferência salva, respeita o que o servidor já renderizou (cookie/OS).
  const root = document.documentElement;
  if (root.dataset.theme === "light") return "light";
  if (root.dataset.theme === "dark") return "dark";
  return root.classList.contains("dark") ? "dark" : "light";
}

function applyTheme(choice: Choice) {
  const root = document.documentElement;
  root.classList.toggle("dark", choice === "dark");
  root.dataset.theme = choice;
  document.cookie = `${STORAGE_KEY}=${choice}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * Duas opções explícitas, sem ciclo de três temas: trocar de tema não pode
 * parecer que o usuário caiu em outro produto. O controle mostra o estado.
 */
export function ThemeToggle() {
  const [choice, setChoice] = useState<Choice>("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    function sync() {
      const saved = readChoice();
      applyTheme(saved);
      setChoice(saved);
    }
    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) sync();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(EVENT, sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(EVENT, sync);
    };
  }, []);

  function choose(next: Choice) {
    applyTheme(next);
    setChoice(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Armazenamento bloqueado: o tema ainda muda nesta sessão.
    }
    window.dispatchEvent(new CustomEvent(EVENT));
  }

  return (
    <div
      role="group"
      aria-label="Aparência"
      className="inline-flex items-center rounded-full border border-border bg-surface-2 p-0.5"
    >
      {(
        [
          { value: "dark" as const, label: "Escuro", Icon: Moon },
          { value: "light" as const, label: "Claro", Icon: Sun },
        ]
      ).map(({ value, label, Icon }) => {
        const active = mounted && choice === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => choose(value)}
            aria-pressed={active}
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-[0.875rem] font-medium transition-colors duration-150",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon aria-hidden className="size-3.5" />
            {label}
          </button>
        );
      })}
    </div>
  );
}

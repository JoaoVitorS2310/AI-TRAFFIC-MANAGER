"use client";

import { useEffect, useState } from "react";
import { Moon, Sparkles, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "atm-theme";
const EVENT = "atm-theme-change";

type Choice = "light" | "dark" | "midnight" | null;

const NEXT: Record<Exclude<Choice, null>, Exclude<Choice, null>> = {
  light: "dark",
  dark: "midnight",
  midnight: "light",
};

const LABEL: Record<Exclude<Choice, null>, string> = {
  light: "Claro",
  dark: "Escuro",
  midnight: "Preto com azul claro",
};

function readChoice(): Choice {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "dark" || value === "light" || value === "midnight" ? value : null;
  } catch {
    return null;
  }
}

function applyTheme(choice: Choice) {
  const root = document.documentElement;
  root.classList.toggle("dark", choice !== "light");
  if (choice) root.dataset.theme = choice;
  else delete root.dataset.theme;
  document.cookie = choice
    ? `${STORAGE_KEY}=${choice}; path=/; max-age=31536000; samesite=lax`
    : `${STORAGE_KEY}=; path=/; max-age=0; samesite=lax`;
}

export function ThemeToggle() {
  const [choice, setChoice] = useState<Exclude<Choice, null>>("dark");

  useEffect(() => {
    function sync() {
      const saved = readChoice() ?? "dark";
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

  function toggle() {
    const next = NEXT[choice];
    applyTheme(next);
    setChoice(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Armazenamento bloqueado: o tema ainda muda nesta sessão.
    }
    window.dispatchEvent(new CustomEvent(EVENT));
  }

  const Icon = choice === "light" ? Sun : choice === "midnight" ? Sparkles : Moon;

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={`Tema ${LABEL[choice]}. Clique para usar ${LABEL[NEXT[choice]]}.`}
      aria-pressed={choice !== "light"}
      title={`Tema: ${LABEL[choice]} — clique para ${LABEL[NEXT[choice]]}`}
    >
      <Icon aria-hidden className="size-4" />
    </Button>
  );
}

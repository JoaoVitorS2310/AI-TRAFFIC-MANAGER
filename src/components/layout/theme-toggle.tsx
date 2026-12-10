"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "atm-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";
const EVENT = "atm-theme-change";

type Choice = "light" | "dark" | null;

function readChoice(): Choice {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "dark" || value === "light" ? value : null;
  } catch {
    return null;
  }
}

function systemPrefersDark() {
  return typeof window !== "undefined" && window.matchMedia(DARK_QUERY).matches;
}

function applyTheme(dark: boolean, choice: Choice) {
  const root = document.documentElement;
  // .dark mantém os utilitários dark:; data-theme fixa a escolha explícita.
  root.classList.toggle("dark", dark);
  if (choice) root.dataset.theme = choice;
  else delete root.dataset.theme;
  document.cookie = choice
    ? `${STORAGE_KEY}=${choice}; path=/; max-age=31536000; samesite=lax`
    : `${STORAGE_KEY}=; path=/; max-age=0; samesite=lax`;
}

export function ThemeToggle() {
  // Valor neutro no SSR; o efeito sincroniza com a preferência real na montagem.
  const [dark, setDark] = useState(false);

  useEffect(() => {
    function sync() {
      const choice = readChoice();
      const next = choice ? choice === "dark" : systemPrefersDark();
      applyTheme(next, choice);
      setDark(next);
    }

    sync();
    const media = window.matchMedia(DARK_QUERY);
    const onSystemChange = () => {
      if (!readChoice()) sync(); // sem escolha salva, acompanha o sistema
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) sync();
    };

    media.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    window.addEventListener(EVENT, sync);
    return () => {
      media.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(EVENT, sync);
    };
  }, []);

  function toggle() {
    const next = !dark;
    const choice: Choice = next ? "dark" : "light";
    applyTheme(next, choice);
    setDark(next);
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // Armazenamento bloqueado: o tema ainda muda nesta sessão.
    }
    window.dispatchEvent(new CustomEvent(EVENT));
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={dark ? "Usar tema claro" : "Usar tema escuro"}
      aria-pressed={dark}
      title={dark ? "Tema escuro" : "Tema claro"}
    >
      {dark ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
    </Button>
  );
}

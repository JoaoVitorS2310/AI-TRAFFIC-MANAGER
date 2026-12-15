"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bell, GraduationCap, Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Mode = "manager" | "beginner";

/** Permite trocar a experiência sem refazer o onboarding. */
export function ExperiencePanel({ current }: { current: Mode }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(current);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function save(next: Mode) {
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/onboarding/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trafficProfile: next }),
      });
      const text = await response.text();
      let payload: { error?: string } = {};
      try {
        payload = text ? (JSON.parse(text) as { error?: string }) : {};
      } catch {
        payload = {};
      }
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível trocar o modo.");
      setMode(next);
      setMessage("Modo atualizado. O painel já está adaptado.");
      router.refresh();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível trocar o modo.");
    } finally {
      setSaving(false);
    }
  }

  const options = [
    {
      id: "beginner" as const,
      title: "Nunca mexi com anúncios",
      text: "Explicações simples e um passo a passo para criar a primeira campanha.",
      icon: GraduationCap,
    },
    {
      id: "manager" as const,
      title: "Já trabalho com tráfego pago",
      text: "Dados completos, comparações e atalhos para mexer rápido.",
      icon: Gauge,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 md:grid-cols-2">
        {options.map((option) => {
          const Icon = option.icon;
          const selected = mode === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => void save(option.id)}
              disabled={saving}
              aria-pressed={selected}
              className={cn(
                "flex flex-col rounded-xl border p-5 text-left transition-transform hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
                selected ? "border-primary bg-primary-soft" : "border-border bg-card",
              )}
            >
              <Icon aria-hidden className="size-5 text-primary" />
              <span className="mt-3 font-semibold">{option.title}</span>
              <span className="mt-1 text-sm leading-relaxed text-muted-foreground">{option.text}</span>
            </button>
          );
        })}
      </div>
      {message && (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {saving ? "Salvando..." : "A escolha vale para esta organização e pode ser mudada quando quiser."}
      </p>
      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button asChild variant="outline" size="sm">
          <Link href="/settings/notificacoes" transitionTypes={["nav-forward"]}>
            <Bell aria-hidden /> Ajustar notificações no WhatsApp
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/campanha/nova" transitionTypes={["nav-forward"]}>
            Criar minha primeira campanha com a IA <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
    </div>
  );
}

"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Falha no painel:", error);
  }, [error]);

  const digest =
    error && typeof error === "object" && "digest" in error
      ? String((error as { digest?: unknown }).digest ?? "")
      : null;

  return (
    <div role="alert" className="ctrl-card mx-auto mt-8 max-w-2xl p-8 text-center">
      <p className="atm-kicker justify-center">Painel</p>
      <h1 className="mt-4 text-2xl font-semibold">Esta seção não carregou</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Tente novamente. Se o erro persistir, use o menu para abrir outra área do painel.
      </p>
      {digest && (
        <p className="mt-3 text-xs text-muted-foreground">Referência do erro: {digest}</p>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={() => retry()}>
          <RefreshCw aria-hidden className="size-4" /> Tentar novamente
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard">Voltar à visão geral</Link>
        </Button>
      </div>
    </div>
  );
}

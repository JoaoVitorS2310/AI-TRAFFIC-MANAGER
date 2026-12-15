"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isStaleChunkError, reloadOnceForStaleChunk } from "@/lib/stale-chunk";

export default function DashboardError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const staleChunk = isStaleChunkError(error);

  useEffect(() => {
    console.error("Falha no painel:", error);
    if (staleChunk) reloadOnceForStaleChunk();
  }, [error, staleChunk]);

  const digest =
    error && typeof error === "object" && "digest" in error
      ? String((error as { digest?: unknown }).digest ?? "")
      : null;

  return (
    <div role="alert" className="mx-auto mt-8 max-w-2xl rounded-2xl border border-border bg-card p-8 text-center">
      <p className="text-sm font-medium text-muted-foreground">Painel</p>
      <h1 className="mt-3 text-2xl font-semibold text-balance">Esta seção não carregou</h1>
      <p className="mt-2 text-base leading-relaxed text-muted-foreground">
        {staleChunk
          ? "O navegador ficou com uma versão antiga dos arquivos. Recarregue a página para pegar a versão nova."
          : "Tente novamente. Se o erro persistir, use o menu para abrir outra área do painel."}
      </p>
      {digest && (
        <p className="mt-3 text-sm text-muted-foreground">Referência do erro: {digest}</p>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button
          onClick={() => {
            if (staleChunk) window.location.reload();
            else retry();
          }}
        >
          <RefreshCw aria-hidden className="size-4" /> {staleChunk ? "Recarregar página" : "Tentar novamente"}
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard">Voltar à visão geral</Link>
        </Button>
      </div>
    </div>
  );
}

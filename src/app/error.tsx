"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isStaleChunkError, reloadOnceForStaleChunk } from "@/lib/stale-chunk";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const staleChunk = isStaleChunkError(error);

  useEffect(() => {
    console.error("Falha na aplicação:", error);
    if (staleChunk) reloadOnceForStaleChunk();
  }, [error, staleChunk]);

  const digest =
    error && typeof error === "object" && "digest" in error
      ? String((error as { digest?: unknown }).digest ?? "")
      : null;

  return (
    <main
      id="conteudo-principal"
      className="mx-auto flex min-h-[70svh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center"
    >
      <div role="alert" className="w-full rounded-2xl border border-border bg-card p-8">
        <p className="text-sm font-medium text-muted-foreground">Ops</p>
        <h1 className="mt-3 text-2xl font-semibold text-balance">
          Não conseguimos carregar esta página
        </h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          {staleChunk
            ? "O navegador ficou com uma versão antiga dos arquivos. Recarregue a página para pegar a versão nova — seus dados continuam salvos."
            : "Ocorreu um erro inesperado. Tente novamente; se o problema continuar, volte ao início e abra a página pelo menu."}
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
            <RefreshCw aria-hidden className="size-4" />
            {staleChunk ? "Recarregar página" : "Tentar novamente"}
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">Voltar ao início</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

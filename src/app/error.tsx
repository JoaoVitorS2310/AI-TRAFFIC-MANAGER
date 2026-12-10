"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Falha na aplicação:", error);
  }, [error]);

  const digest =
    error && typeof error === "object" && "digest" in error
      ? String((error as { digest?: unknown }).digest ?? "")
      : null;

  /**
   * Erros de chunk acontecem quando uma nova versão é publicada (ou o dev server
   * recompila) enquanto a aba aberta ainda aponta para arquivos antigos. Nesse
   * caso, retry no mesmo bundle não resolve: precisa recarregar a página.
   */
  const message = error instanceof globalThis.Error ? error.message : "";
  const staleChunk = /chunk|dynamically imported module|importing a module script failed/i.test(message);

  return (
    <main
      id="conteudo-principal"
      className="mx-auto flex min-h-[70svh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center"
    >
      <div role="alert" className="ctrl-card w-full p-8">
        <p className="atm-kicker justify-center">Ops</p>
        <h1 className="mt-4 text-2xl font-semibold">Não conseguimos carregar esta página</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {staleChunk
            ? "Uma atualização foi publicada enquanto você navegava. Recarregue a página para pegar a versão nova."
            : "Ocorreu um erro inesperado. Tente novamente; se o problema continuar, volte ao início e abra a página pelo menu."}
        </p>
        {digest && (
          <p className="mt-3 text-xs text-muted-foreground">Referência do erro: {digest}</p>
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

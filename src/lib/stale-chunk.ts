/**
 * Erros de chunk acontecem quando o navegador guarda arquivos de uma versão
 * antiga (deploy novo ou dev server recompilado). Nesse caso o retry no mesmo
 * bundle nunca resolve: é preciso buscar o documento de novo.
 */
const STALE_CHUNK =
  /chunk|module factory|dynamically imported|importing a module script|failed to fetch/i;

const RELOAD_KEY = "sf-stale-reload";

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message?: unknown }).message ?? "");
  }
  return "";
}

export function isStaleChunkError(error: unknown): boolean {
  return STALE_CHUNK.test(messageOf(error));
}

/**
 * Recarrega uma única vez por minuto. Se a falha persistir, a tela de erro
 * mostra o botão manual em vez de entrar em laço de recarregamento.
 */
export function reloadOnceForStaleChunk(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Number.isFinite(last) && Date.now() - last < 60_000) return false;
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

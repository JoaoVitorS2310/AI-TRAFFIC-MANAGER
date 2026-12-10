import {
  createMetaAbortSignal,
  ExternalServiceError,
  metaRetryBaseDelayMs,
  retryTransient,
} from "@/server/ai/resilience";
import { metaConfig } from "./config";

/** Erro tipado da Graph API. Mantém `status` por compatibilidade com chamadores existentes. */
export class MetaApiError extends ExternalServiceError {
  constructor(message: string, status: number, friendlyMessage?: string, retryAfterMs?: number) {
    super(message, {
      service: "meta",
      status,
      code: `META_HTTP_${status}`,
      friendlyMessage,
      retryAfterMs,
    });
    this.name = "MetaApiError";
  }
}

type GraphList<T> = { data?: T[]; paging?: { next?: string; cursors?: { after?: string } } };

function retryAfterMs(header: string | null) {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, Math.min(seconds * 1000, 30_000));
  const date = new Date(header).getTime();
  if (Number.isFinite(date)) return Math.max(0, Math.min(date - Date.now(), 30_000));
  return undefined;
}

/** Timeout configurável em toda requisição externa (META_REQUEST_TIMEOUT_MS). */
async function fetchGraph(url: URL | string, init: RequestInit) {
  try {
    return await fetch(url, { ...init, signal: createMetaAbortSignal(), cache: "no-store" });
  } catch (cause) {
    throw new ExternalServiceError("Tempo limite ou falha de rede ao consultar a Meta API", {
      service: "meta",
      code: "META_NETWORK_ERROR",
      friendlyMessage: "A Meta demorou para responder. Tente novamente em instantes.",
      cause,
    });
  }
}

async function readJson<T>(response: Response) {
  try {
    return (await response.json()) as T;
  } catch (cause) {
    throw new ExternalServiceError("Resposta inválida da Meta API", {
      service: "meta",
      status: response.status,
      code: "META_INVALID_JSON",
      friendlyMessage: "A Meta respondeu com um formato inesperado. Tente novamente em instantes.",
      cause,
    });
  }
}

/** Leitura na Graph API: retry com backoff apenas em 429/5xx. */
export async function graphGet<T>(pathOrUrl: string, accessToken: string, params: Record<string, string> = {}) {
  const config = metaConfig();
  const isAbsolute = pathOrUrl.startsWith("http");
  const url = new URL(isAbsolute ? pathOrUrl : `${config.graphBase}${pathOrUrl}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  return retryTransient(async () => {
    const response = await fetchGraph(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (response.ok) return readJson<T>(response);

    const status = response.status;
    if (status === 429 || (status >= 500 && status < 600)) {
      throw new MetaApiError(
        `Meta API temporariamente indisponível (${status})`,
        status,
        "A Meta está temporariamente indisponível. Tente novamente em instantes.",
        retryAfterMs(response.headers.get("retry-after")),
      );
    }
    throw new MetaApiError(`Erro na Meta API (${status})`, status);
  }, { service: "meta", baseDelayMs: metaRetryBaseDelayMs() });
}

/**
 * Escrita na Graph API. SEM retry automático: alterações não são idempotentes e
 * repeti-las poderia duplicar uma mudança real. Chamada apenas após aprovação
 * humana e liberação por configuração.
 */
export async function graphPost<T>(path: string, accessToken: string, body: Record<string, string | number>) {
  const config = metaConfig();
  const url = `${config.graphBase}${path}`;
  const form = new URLSearchParams();
  for (const [key, value] of Object.entries(body)) form.set(key, String(value));
  form.set("access_token", accessToken);

  const response = await fetchGraph(url, { method: "POST", body: form });
  if (!response.ok) {
    const status = response.status;
    throw new MetaApiError(
      `Falha ao aplicar alteração na Meta (${status})`,
      status,
      "Não foi possível aplicar a alteração na Meta agora. Nenhuma outra tentativa automática foi feita.",
    );
  }
  return readJson<T>(response);
}

/** Percorre todas as páginas usando cursor, com limite de segurança. */
export async function graphGetAll<T>(
  path: string,
  accessToken: string,
  params: Record<string, string>,
  maxPages = 50,
) {
  const items: T[] = [];
  let next: string | undefined;

  for (let page = 0; page < maxPages; page += 1) {
    const payload = next
      ? await graphGet<GraphList<T>>(next, accessToken)
      : await graphGet<GraphList<T>>(path, accessToken, { limit: "100", ...params });

    items.push(...(payload.data ?? []));
    next = payload.paging?.next;
    if (!next) break;
  }

  return items;
}

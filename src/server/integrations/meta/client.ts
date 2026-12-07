import { metaConfig } from "./config";

export class MetaApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type GraphList<T> = { data?: T[]; paging?: { next?: string; cursors?: { after?: string } } };

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function graphGet<T>(pathOrUrl: string, accessToken: string, params: Record<string, string> = {}) {
  const config = metaConfig();
  const isAbsolute = pathOrUrl.startsWith("http");
  const url = new URL(isAbsolute ? pathOrUrl : `${config.graphBase}${pathOrUrl}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    if (response.ok) return (await response.json()) as T;

    // Respeita limites da Graph API: backoff exponencial em 429/5xx.
    if (response.status === 429 || response.status >= 500) {
      lastError = new MetaApiError(`Meta API temporariamente indisponível (${response.status})`, response.status);
      await sleep(2 ** attempt * 500);
      continue;
    }

    throw new MetaApiError(`Erro na Meta API (${response.status})`, response.status);
  }
  throw lastError ?? new MetaApiError("Falha ao consultar Meta API", 500);
}

/** Escrita na Graph API. Chamada apenas após aprovação humana e liberação por configuração. */
export async function graphPost<T>(path: string, accessToken: string, body: Record<string, string | number>) {
  const config = metaConfig();
  const url = `${config.graphBase}${path}`;
  const form = new URLSearchParams();
  for (const [key, value] of Object.entries(body)) form.set(key, String(value));
  form.set("access_token", accessToken);

  const response = await fetch(url, { method: "POST", body: form, cache: "no-store" });
  if (!response.ok) {
    throw new MetaApiError(`Falha ao aplicar alteração na Meta (${response.status})`, response.status);
  }
  return (await response.json()) as T;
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

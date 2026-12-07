import { assertMetaConfigured, META_SCOPES, metaConfig } from "./config";
import { createOpaqueState, createPkcePair } from "./crypto";

export function buildAuthorizationUrl(input: { state: string; codeChallenge: string }) {
  const config = assertMetaConfigured();
  const url = new URL("https://www.facebook.com/dialog/oauth");
  url.searchParams.set("client_id", config.appId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", META_SCOPES.join(","));
  url.searchParams.set("state", input.state);
  url.searchParams.set("code_challenge", input.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

export function startOAuthFlow() {
  const { verifier, challenge } = createPkcePair();
  const state = createOpaqueState();
  const url = buildAuthorizationUrl({ state, codeChallenge: challenge });
  return { url, state, verifier };
}

type TokenResponse = { access_token: string; token_type?: string; expires_in?: number };

async function readJson(response: Response) {
  const text = await response.text();
  if (!response.ok) {
    // Não inclui o corpo cru: a Meta pode ecoar credenciais em mensagens de erro.
    throw new Error(`Falha na troca de token com a Meta (HTTP ${response.status})`);
  }
  return JSON.parse(text) as TokenResponse;
}

export async function exchangeCodeForToken(code: string, codeVerifier: string) {
  const config = assertMetaConfigured();
  const short = await fetch(`${config.graphBase}/oauth/access_token`, {
    method: "POST",
    body: new URLSearchParams({
      client_id: config.appId,
      client_secret: config.appSecret,
      code,
      redirect_uri: config.redirectUri,
      code_verifier: codeVerifier,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  const shortToken = await readJson(short);

  // Token de longa duração (~60 dias); renovação posterior é feita pelo sync.
  const longUrl = new URL(`${config.graphBase}/oauth/access_token`);
  longUrl.searchParams.set("grant_type", "fb_exchange_token");
  longUrl.searchParams.set("client_id", config.appId);
  longUrl.searchParams.set("client_secret", config.appSecret);
  longUrl.searchParams.set("fb_exchange_token", shortToken.access_token);

  const longResponse = await fetch(longUrl, { cache: "no-store" });
  const longToken = await readJson(longResponse);

  return {
    accessToken: longToken.access_token || shortToken.access_token,
    expiresAt: longToken.expires_in
      ? new Date(Date.now() + longToken.expires_in * 1000)
      : null,
  };
}

type DebugTokenResponse = {
  data?: {
    is_valid?: boolean;
    user_id?: string;
    scopes?: string[];
    expires_at?: number;
  };
};

export async function inspectToken(accessToken: string) {
  const config = assertMetaConfigured();
  const url = new URL(`${config.graphBase}/debug_token`);
  url.searchParams.set("input_token", accessToken);
  url.searchParams.set("access_token", `${config.appId}|${config.appSecret}`);

  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Falha ao validar token da Meta (HTTP ${response.status})`);
  const payload = (await response.json()) as DebugTokenResponse;

  if (!payload.data?.is_valid || !payload.data.user_id) {
    throw new Error("Token da Meta inválido ou sem usuário associado");
  }

  return {
    metaUserId: payload.data.user_id,
    scopes: payload.data.scopes ?? [],
    expiresAt: payload.data.expires_at
      ? new Date(payload.data.expires_at * 1000)
      : null,
  };
}

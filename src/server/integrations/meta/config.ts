import { getServerEnv } from "@/lib/env";

export const META_SCOPES = ["ads_read", "ads_management"] as const;

export function metaConfig() {
  const env = getServerEnv();
  return {
    apiVersion: "v24.0",
    appId: env.META_APP_ID,
    appSecret: env.META_APP_SECRET,
    redirectUri: env.META_OAUTH_REDIRECT_URI,
    webhookVerifyToken: env.META_WEBHOOK_VERIFY_TOKEN,
    graphBase: "https://graph.facebook.com/v24.0",
  };
}

/** Nunca cria uma "conexão de demonstração": sem credenciais a integração falha explicitamente. */
export function assertMetaConfigured() {
  const config = metaConfig();
  if (!config.appId || !config.appSecret || !config.redirectUri) {
    throw new Error(
      "Integração Meta não configurada. Defina META_APP_ID, META_APP_SECRET e META_OAUTH_REDIRECT_URI.",
    );
  }
  return config;
}

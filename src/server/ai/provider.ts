import { createOpenAI, openai } from "@ai-sdk/openai";
import { google } from "@ai-sdk/google";
import { getServerEnv } from "@/lib/env";

/**
 * Provedor único de IA. Muse usa a Meta Model API compatível com OpenAI,
 * mas é um provedor separado de Gemini/OpenAI — nunca confundir com dados do Instagram.
 */
export function aiModel() {
  const env = getServerEnv();

  if (env.AI_PROVIDER === "google") {
    return google(env.GEMINI_MODEL || "gemini-3.5-flash-lite");
  }

  if (env.AI_PROVIDER === "muse") {
    const muse = createOpenAI({
      apiKey: env.MUSE_API_KEY,
      baseURL: env.MUSE_BASE_URL || "https://api.meta.ai/v1",
    });
    return muse(env.MUSE_MODEL || "muse-spark-1.3");
  }

  return openai(env.AI_MODEL || "gpt-4o-mini");
}

export function hasAiCredentials() {
  const env = getServerEnv();
  if (env.AI_PROVIDER === "google") return Boolean(env.GEMINI_API_KEY);
  if (env.AI_PROVIDER === "muse") return Boolean(env.MUSE_API_KEY);
  return Boolean(env.OPENAI_API_KEY);
}

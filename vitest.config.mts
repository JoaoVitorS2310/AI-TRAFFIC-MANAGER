import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: {
      DATABASE_URL:
        "postgresql://postgres:postgres@localhost:5432/ai_traffic_manager_test?schema=public",
      BETTER_AUTH_SECRET: "test-only-secret-with-at-least-32-characters",
      BETTER_AUTH_URL: "http://localhost:3000",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      META_APP_ID: "test-app-id",
      META_APP_SECRET: "test-app-secret",
      META_OAUTH_REDIRECT_URI: "http://localhost:3000/api/integrations/meta/oauth/callback",
      META_WEBHOOK_VERIFY_TOKEN: "test-verify-token",
      TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
    },
  },
});

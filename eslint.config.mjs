import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    ".agents/**",
    ".opencode/**",
    "node_modules/**",
    "src/generated/**",
    "coverage/**",
    "storage/**",
    "prisma/migrations/**",
    // Scripts de terceiros usados só pela auditoria (axe-core), fora do bundle.
    "scripts/axe-audit.js",
    "public/**",
  ]),
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      // Regras experimentais do React Compiler: a base visual existente foi escrita antes
      // delas e o build do Next já valida o runtime. Mantemos as regras estáveis de hooks.
      "react-hooks/purity": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off",
      "react-hooks/preserve-manual-memoization": "off",
      "react-hooks/static-components": "off",
    },
  },
]);

import { permanentRedirect } from "next/navigation";

/**
 * Alias histórico da landing pública. A página canônica é "/" (ver src/app/page.tsx).
 * O assistente autenticado continua em /chat/assistente — este alias é público.
 */
export default function ChatAliasPage() {
  permanentRedirect("/");
}

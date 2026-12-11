import { permanentRedirect } from "next/navigation";

/**
 * A Central de Campanhas foi fundida no fluxo de Criação.
 * Destinos das abas antigas:
 * - campanhas → /campaigns
 * - análise/referências → /campanha/pesquisa
 * - criativo/roteiro → /campanha/criativo
 * - chat → /chat/assistente
 */
export default function CentralAliasPage() {
  permanentRedirect("/campanha/nova");
}

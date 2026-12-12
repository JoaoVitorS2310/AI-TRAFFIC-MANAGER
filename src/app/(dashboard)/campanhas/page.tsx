import { permanentRedirect } from "next/navigation";

/** Alias em português para a lista de campanhas (página canônica: /campaigns). */
export default function CampanhasAliasPage() {
  permanentRedirect("/campaigns");
}

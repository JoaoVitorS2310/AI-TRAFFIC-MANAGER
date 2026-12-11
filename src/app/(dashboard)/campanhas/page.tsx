import { permanentRedirect } from "next/navigation";

/** Alias em português para a lista de campanhas. */
export default function CampanhasAliasPage() {
  permanentRedirect("/campaigns");
}

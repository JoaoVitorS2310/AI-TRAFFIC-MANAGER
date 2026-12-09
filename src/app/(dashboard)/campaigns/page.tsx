import { redirect } from "next/navigation";

/** Campanhas passaram a fazer parte da Visão Geral. Mantemos a rota antiga como atalho. */
export default function LegacyCampaignsPage() {
  redirect("/dashboard#campanhas");
}

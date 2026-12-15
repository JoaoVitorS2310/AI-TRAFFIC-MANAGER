import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { CreativeScript } from "@/components/campaigns/creative-script";

export const metadata: Metadata = {
  title: "Roteiro do criativo",
  description: "Gere um roteiro original de vídeo para o seu anúncio.",
};

export default function CriativoPage() {
  return (
    <PageTransition>
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <PageHeader
          title="Criativos"
          description="Crie o roteiro do seu anúncio: conte o que você vende e o que quer dizer. A IA escreve uma versão original, sem copiar ninguém."
          breadcrumb={[
            { label: "Painel", href: "/dashboard" },
            { label: "Criativos" },
          ]}
        />
        <CreativeScript />
      </div>
    </PageTransition>
  );
}

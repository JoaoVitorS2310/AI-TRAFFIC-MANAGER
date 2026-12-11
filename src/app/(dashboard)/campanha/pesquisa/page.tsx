import { CreativeResearch } from "@/components/campaigns/creative-research";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";

export const metadata = {
  title: "Pesquisa de criativos",
  description: "Analise padrões gerais de anúncios colados por você, sem copiar criativos de concorrentes.",
};

export default function PesquisaPage() {
  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Pesquisa de criativos"
          description="Cole referências que você encontrou para uma leitura de padrões gerais. Nunca copiamos o criativo de outra empresa."
          breadcrumb={[
            { label: "Painel", href: "/dashboard" },
            { label: "Criação" },
            { label: "Pesquisa" },
          ]}
        />
        <CreativeResearch />
      </div>
    </PageTransition>
  );
}

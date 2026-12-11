import { CampaignWizard } from "@/components/campaigns/campaign-wizard";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";

export const metadata = {
  title: "Criar minha primeira campanha com a IA",
  description: "Responda seis perguntas curtas e veja um resumo simples da sua campanha antes de qualquer decisão.",
};

export default function NovaCampanhaPage() {
  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Criar minha primeira campanha com a IA"
          description="Uma pergunta por vez. Você vê um resumo simples antes de decidir qualquer coisa."
          breadcrumb={[
            { label: "Painel", href: "/dashboard" },
            { label: "Central de Campanhas", href: "/central" },
            { label: "Nova campanha" },
          ]}
        />
        <CampaignWizard />
      </div>
    </PageTransition>
  );
}

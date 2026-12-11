import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { CampaignReview } from "@/components/campaigns/campaign-review";

export const metadata: Metadata = {
  title: "Revisar campanha",
  description: "Revise a montagem da sua campanha antes de publicar.",
};

export default function RevisarCampanhaPage() {
  return (
    <PageTransition>
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <PageHeader
          title="Sua campanha montada"
          description="Tudo o que você respondeu, organizado para conferir com calma. Nada é publicado sem sua confirmação."
          breadcrumb={[
            { label: "Painel", href: "/dashboard" },
            { label: "Nova campanha", href: "/campanha/nova" },
            { label: "Revisão" },
          ]}
        />
        <CampaignReview />
      </div>
    </PageTransition>
  );
}

import { PublishPanel } from "@/components/campaigns/publish-panel";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";

export const metadata = {
  title: "Publicar campanha",
  description: "Revise planos salvos e confirme cada etapa antes de aprovar, publicar ou ativar uma campanha.",
};

export default function PublicarPage() {
  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Publicar campanha"
          description="Revise o plano salvo e confirme cada passo com uma frase explícita. Nada é publicado por acidente."
          breadcrumb={[
            { label: "Painel", href: "/dashboard" },
            { label: "Criação" },
            { label: "Publicar" },
          ]}
        />
        <PublishPanel />
      </div>
    </PageTransition>
  );
}

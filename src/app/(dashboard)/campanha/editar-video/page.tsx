import { VideoEditPanel } from "@/components/campaigns/video-edit-panel";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";

export const metadata = {
  title: "Editar vídeo",
  description: "Monte um plano de edição para um vídeo enviado, escolhendo formato e observações.",
};

export default function EditarVideoPage() {
  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Editar vídeo"
          description="Escolha um vídeo enviado, defina o formato e gere um plano de edição. A aplicação real depende de processamento e não acontece aqui."
          breadcrumb={[
            { label: "Painel", href: "/dashboard" },
            { label: "Criação" },
            { label: "Editar vídeo" },
          ]}
        />
        <VideoEditPanel />
      </div>
    </PageTransition>
  );
}

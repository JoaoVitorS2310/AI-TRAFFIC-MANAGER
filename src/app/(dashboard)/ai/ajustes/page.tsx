import { AdjustmentPanel } from "@/components/ai/adjustment-panel";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";

export const metadata = {
  title: "Ajustes com IA",
  description: "Descreva um ajuste em linguagem natural e veja a prévia antes e depois, sem executar mudanças.",
};

export default function AjustesPage() {
  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Ajustes com IA"
          description="Escreva o que você quer mudar e compare com propostas já salvas. A aplicação fica em Otimizações."
          breadcrumb={[
            { label: "Painel", href: "/dashboard" },
            { label: "Inteligência" },
            { label: "Ajustes" },
          ]}
        />
        <AdjustmentPanel />
      </div>
    </PageTransition>
  );
}

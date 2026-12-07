import { StagePlaceholder } from "@/components/layout/stage-placeholder";

export const metadata = { title: "Relatórios" };

export default function ReportsPage() {
  return (
    <StagePlaceholder
      title="Relatórios em implementação"
      stage="Etapa 8 de 10 · Relatórios automáticos"
      description="Relatórios semanais e mensais com snapshot imutável das métricas e exportação em PDF."
    />
  );
}

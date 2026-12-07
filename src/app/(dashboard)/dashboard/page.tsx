import { StagePlaceholder } from "@/components/layout/stage-placeholder";

export const metadata = { title: "Visão geral" };

export default function DashboardPage() {
  return (
    <StagePlaceholder
      title="Painel em implementação"
      stage="Etapa 4 de 10 · Dashboard"
      description="Os cartões de investimento, leads, CPL e os gráficos serão construídos aqui. Nenhum número aparecerá até que existam dados reais ou dados explicitamente marcados como demonstração."
    />
  );
}

import { getDemoDashboardData, DEMO_LABEL } from "@/lib/demo/dashboard";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { CampaignsTable } from "@/components/dashboard/campaigns-table";

export const metadata = { title: "Campanhas" };

export default function CampaignsPage() {
  const data = getDemoDashboardData();

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Campanhas</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Visão das campanhas, conjuntos e anúncios · {DEMO_LABEL}
        </p>
      </header>
      <DemoBanner />
      <CampaignsTable campaigns={data.campaigns} />
      <p className="text-xs text-muted-foreground">
        A sincronização real de campanhas, conjuntos e anúncios será implementada na Etapa 6.
      </p>
    </div>
  );
}

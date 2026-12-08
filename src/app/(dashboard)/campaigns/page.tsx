import { Target } from "lucide-react";
import { getDemoDashboardData, DEMO_LABEL } from "@/lib/demo/dashboard";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Badge } from "@/components/ui/badge";
import { DemoBanner } from "@/components/dashboard/demo-banner";
import { CampaignsTable } from "@/components/dashboard/campaigns-table";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Campanhas" };

export default function CampaignsPage() {
  const data = getDemoDashboardData();

  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Campanhas"
          description="Visão das campanhas, conjuntos de anúncios e criativos."
          breadcrumb={[{ label: "Painel" }, { label: "Monitoramento" }, { label: "Campanhas" }]}
          badge={<Badge variant="warning">{DEMO_LABEL}</Badge>}
        />
        <DemoBanner />
        {data.campaigns.length === 0 ? (
          <EmptyState icon={Target} title="Nenhuma campanha" description="Conecte uma conta de anúncios para sincronizar campanhas reais." />
        ) : (
          <CampaignsTable campaigns={data.campaigns} />
        )}
        <p className="text-xs text-muted-foreground">
          A sincronização real de campanhas, conjuntos e anúncios depende da conexão OAuth com a Meta.
        </p>
      </div>
    </PageTransition>
  );
}

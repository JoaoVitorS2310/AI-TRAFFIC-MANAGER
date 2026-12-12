import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { getDemoDashboardData } from "@/lib/demo/dashboard";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CampaignsTable } from "@/components/dashboard/campaigns-table";
import { AiBadge, PremiumSurface } from "@/components/ui/premium";

export const metadata = { title: "Campanhas" };

export default async function CampaignsPage() {
  await requireTenant();
  const data = getDemoDashboardData();

  return (
    <PageTransition>
      <div className="flex flex-col gap-8">
        <PageHeader
          title="Campanhas"
          description="Veja o que está rodando, o que foi pausado e onde está o seu dinheiro."
          badge={<AiBadge>Leitura da IA</AiBadge>}
          actions={
            <Button asChild>
              <Link href="/campanha/nova"><Plus aria-hidden /> Nova campanha</Link>
            </Button>
          }
        />

        <PremiumSurface aria-label="Lista de campanhas">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Suas campanhas</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {data.campaigns.length} campanha(s) no recorte de demonstração.
              </p>
            </div>
            <Link href="/campanha/publicar" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline">
              Revisar e publicar <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </div>
          {data.campaigns.length === 0 ? (
            <EmptyState
              icon={Plus}
              title="Nenhuma campanha por aqui"
              description="Crie sua primeira campanha com a IA em poucos passos."
              action={<Button asChild><Link href="/campanha/nova">Criar campanha</Link></Button>}
            />
          ) : (
            <CampaignsTable campaigns={data.campaigns} />
          )}
        </PremiumSurface>
      </div>
    </PageTransition>
  );
}

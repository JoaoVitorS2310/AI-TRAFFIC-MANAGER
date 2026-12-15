import Link from "next/link";
import { Link2, Plus } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { getAnalyticsContext } from "@/server/services/metrics";
import { formatDate, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Reveal } from "@/components/ui/reveal";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CampaignsTable } from "@/components/dashboard/campaigns-table";

export const metadata = { title: "Campanhas" };

export default async function CampaignsPage() {
  const tenant = await requireTenant();
  const analytics = await getAnalyticsContext(tenant.organizationId);
  const isReal = analytics.source === "meta";
  const campaigns = isReal ? analytics.campaigns : [];
  const period = `${formatDate(`${analytics.period.start}T12:00:00`)} a ${formatDate(`${analytics.period.end}T12:00:00`)}`;

  return (
    <PageTransition>
      <div className="flex flex-col gap-8">
        <PageHeader
          title="Campanhas"
          description="O que está rodando, o que está pausado e quanto cada campanha trouxe de conversa."
          actions={
            <Button asChild>
              <Link href="/campanha/nova">
                <Plus aria-hidden />
                Criar campanha
              </Link>
            </Button>
          }
        />

        {campaigns.length === 0 ? (
          <Reveal>
            {isReal ? (
              <EmptyState
                icon={Plus}
                title="Nenhuma campanha neste período"
                description={`A conta Meta está conectada, mas não há campanhas entre ${period}. Ajuste o período nos relatórios ou crie uma campanha nova.`}
                action={
                  <Button asChild>
                    <Link href="/campanha/nova">Criar campanha</Link>
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Link2}
                title="Suas campanhas reais aparecem aqui"
                description="Conecte a conta Meta para o Shark Flow ler campanhas, investimento e conversas. Enquanto não houver conexão, esta tela fica vazia — nada é preenchido com exemplo."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button asChild>
                      <Link href="/conta/meta">Conectar conta Meta</Link>
                    </Button>
                    <Button variant="outline" asChild>
                      <Link href="/campanha/nova">Planejar campanha</Link>
                    </Button>
                  </div>
                }
              />
            )}
          </Reveal>
        ) : (
          <Reveal>
            <section aria-labelledby="lista-campanhas" className="flex flex-col gap-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id="lista-campanhas" className="text-lg font-semibold tracking-[-0.01em]">
                    Suas campanhas
                  </h2>
                  <p className="mt-1 text-base text-muted-foreground">
                    {formatNumber(campaigns.length)}{" "}
                    {campaigns.length === 1 ? "campanha" : "campanhas"} entre {period}.
                  </p>
                </div>
                <Link
                  href="/campanha/publicar"
                  className="inline-flex min-h-11 items-center rounded-sm text-base font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Revisar e publicar
                </Link>
              </div>

              <CampaignsTable campaigns={campaigns} />

              <p className="text-sm text-muted-foreground">
                Fonte: API oficial da Meta, referente ao período exibido. Nenhum valor é estimado.
              </p>
            </section>
          </Reveal>
        )}
      </div>
    </PageTransition>
  );
}

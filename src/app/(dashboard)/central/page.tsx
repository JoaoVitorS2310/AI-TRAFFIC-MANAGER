import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { CentralView } from "@/components/campaigns/central-view";

export const metadata = { title: "Central de Campanhas" };

export default async function CentralPage() {
  const tenant = await requireTenant();
  const profile = await prisma.companyProfile.findUnique({
    where: { organizationId: tenant.organizationId },
    select: { trafficProfile: true },
  });

  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Central de Campanhas"
          description="Do primeiro insight ao criativo: um assistente para quem está começando no tráfego pago."
          breadcrumb={[{ label: "Painel" }, { label: "Central de Campanhas" }]}
        />
        <CentralView beginner={profile?.trafficProfile === "beginner"} />
      </div>
    </PageTransition>
  );
}

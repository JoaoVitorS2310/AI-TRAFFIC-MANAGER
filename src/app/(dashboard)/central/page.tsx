import { Suspense } from "react";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Skeleton } from "@/components/ui/skeleton";
import { CentralView } from "@/components/campaigns/central-view";

export const metadata = { title: "Central de Campanhas" };

async function CentralContent() {
  const tenant = await requireTenant();
  const profile = await prisma.companyProfile.findUnique({
    where: { organizationId: tenant.organizationId },
    select: { trafficProfile: true },
  });
  return <CentralView beginner={profile?.trafficProfile === "beginner"} />;
}

export default function CentralPage() {
  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Central de Campanhas"
          description="Do primeiro insight ao criativo: um assistente para quem está começando no tráfego pago."
          breadcrumb={[{ label: "Painel" }, { label: "Central de Campanhas" }]}
        />
        <Suspense fallback={<div aria-busy="true" className="flex flex-col gap-4"><Skeleton className="h-12 rounded-full" /><Skeleton className="h-96 rounded-xl" /></div>}>
          <CentralContent />
        </Suspense>
      </div>
    </PageTransition>
  );
}

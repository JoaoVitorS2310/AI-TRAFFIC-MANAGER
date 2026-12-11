import { cache, Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { getDemoDashboardData, DEMO_LABEL } from "@/lib/demo/dashboard";
import { PageTransition } from "@/components/ui/page-transition";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { OwnerDashboard } from "@/components/dashboard/owner-dashboard";
import { ProDashboard } from "@/components/dashboard/pro-dashboard";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "Visão geral" };

const getProfile = cache(async () => {
  const tenant = await requireTenant();
  return prisma.companyProfile.findUnique({
    where: { organizationId: tenant.organizationId },
    select: { id: true, trafficProfile: true },
  });
});

async function ProfileAlert() {
  const profile = await getProfile();
  if (profile) return null;
  return (
    <Alert variant="info" title="Complete o perfil da empresa">
      <span className="flex flex-wrap items-center gap-3">
        Responda sobre ramo, objetivo e cidades para deixar as respostas da IA mais úteis.
        <Button size="sm" variant="outline" asChild>
          <Link href="/boas-vindas">Completar agora</Link>
        </Button>
      </span>
    </Alert>
  );
}

async function BeginnerShortcut() {
  const profile = await getProfile();
  if (profile?.trafficProfile !== "beginner") return null;
  return (
    <div className="ctrl-card flex flex-wrap items-center justify-between gap-3 border-primary/30 bg-primary-soft p-5">
      <div>
        <p className="font-semibold">Comece por aqui</p>
        <p className="mt-1 text-sm text-muted-foreground">Crie sua primeira campanha com ajuda da IA, passo a passo.</p>
      </div>
      <Button asChild>
        <Link href="/central" transitionTypes={["nav-forward"]}>Abrir Central de Campanhas <ArrowUpRight aria-hidden /></Link>
      </Button>
    </div>
  );
}

export default async function DashboardPage() {
  const [data, profile] = await Promise.all([getDemoDashboardData(), getProfile()]);
  const beginner = profile?.trafficProfile === "beginner";

  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <Suspense fallback={<div aria-busy="true"><Skeleton className="h-24 rounded-lg" /></div>}>
          <ProfileAlert />
        </Suspense>

        <Suspense fallback={null}>
          <BeginnerShortcut />
        </Suspense>

        {beginner ? <OwnerDashboard data={data} /> : <ProDashboard data={data} />}

        <p className="pb-2 text-xs text-muted-foreground">
          Fonte: gerador local de dados fictícios ({DEMO_LABEL}). Nenhuma requisição foi feita à Meta Marketing API.
        </p>
      </div>
    </PageTransition>
  );
}

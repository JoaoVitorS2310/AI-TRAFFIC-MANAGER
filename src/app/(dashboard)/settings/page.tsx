import { Suspense } from "react";
import { AlertTriangle, GraduationCap, Users } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { getPlan } from "@/lib/plans/catalog";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/status-pill";
import { Skeleton } from "@/components/ui/skeleton";
import { MembersPanel } from "@/components/settings/members-panel";
import { CancelPanel } from "@/components/settings/cancel-panel";
import { ExperiencePanel } from "@/components/settings/experience-panel";

export const metadata = { title: "Configurações" };

async function SettingsData() {
  const tenant = await requireTenant();

  const [subscription, profile] = await Promise.all([
    prisma.subscription.findUnique({
      where: { organizationId: tenant.organizationId },
      select: { planCode: true, status: true, currentPeriodEnd: true, commitmentEnd: true },
    }),
    prisma.companyProfile.findUnique({
      where: { organizationId: tenant.organizationId },
      select: { trafficProfile: true },
    }),
  ]);

  return (
    <>
      <Card className="atm-surface atm-lift overflow-hidden">
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
          <div className="flex gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm"><GraduationCap aria-hidden className="size-[18px]" /></span>
            <div>
              <h2 className="text-base font-semibold leading-tight text-balance">Como você quer usar o Shark Flow?</h2>
              <CardDescription>Troque entre o modo iniciante e o modo profissional quando quiser.</CardDescription>
            </div>
          </div>
          <StatusPill label={profile?.trafficProfile === "beginner" ? "Iniciante" : "Profissional"} tone="primary" />
        </CardHeader>
        <CardContent>
          <ExperiencePanel current={profile?.trafficProfile === "beginner" ? "beginner" : "manager"} />
        </CardContent>
      </Card>

      <Card className="atm-surface atm-lift overflow-hidden">
        <CardHeader className="flex-row gap-3">
          <span className="flex size-9 items-center justify-center rounded-sm bg-primary-soft text-primary"><Users aria-hidden className="size-4" /></span>
          <div>
            <h2 className="text-base font-semibold leading-tight text-balance">Membros e permissões</h2>
            <CardDescription>Convites respeitam o limite de usuários do plano.</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <MembersPanel organizationId={tenant.organizationId} role={tenant.role} />
        </CardContent>
      </Card>

      <Card className="atm-surface overflow-hidden">
        <CardHeader className="flex-row gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive"><AlertTriangle aria-hidden className="size-4" /></span>
          <div>
            <h2 className="text-base font-semibold leading-tight text-balance">Cancelamento da assinatura</h2>
            <CardDescription>Revise as condições antes de cancelar. Esta é a última seção das configurações.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <CancelPanel
            planName={getPlan(subscription?.planCode ?? "BASIC")?.name ?? "Básico"}
            currentPeriodEnd={subscription?.currentPeriodEnd?.toISOString() ?? null}
            commitmentEnd={subscription?.commitmentEnd?.toISOString() ?? null}
          />
        </CardContent>
      </Card>
    </>
  );
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const query = await searchParams;

  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Configurações"
          description="Modo de uso, equipe e cancelamento. O plano fica em Plano e saldo; a conta Meta, em Conexões."
          breadcrumb={[{ label: "Painel" }, { label: "Conta" }, { label: "Configurações" }]}
        />

        {query.checkout === "success" && (
          <div className="rounded-lg border border-success/30 bg-success-soft p-4 text-sm text-success" role="status">
            Pagamento aprovado. A assinatura será atualizada quando o Stripe confirmar o evento por webhook.
          </div>
        )}
        {query.checkout === "cancel" && (
          <div className="rounded-lg border border-warning/30 bg-warning-soft p-4 text-sm text-warning" role="status">
            Checkout cancelado. Nenhuma cobrança foi feita.
          </div>
        )}

        <Suspense fallback={<div aria-busy="true" className="flex flex-col gap-4">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-40 rounded-xl" />)}</div>}>
          <SettingsData />
        </Suspense>
      </div>
    </PageTransition>
  );
}

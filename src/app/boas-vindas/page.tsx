import { redirect } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { Building2, Sparkles, Target } from "lucide-react";
import { auth } from "@/server/auth/auth";
import { prisma } from "@/server/db/prisma";
import { OnboardingFlow } from "@/components/auth/onboarding-flow";
import { Card, CardContent } from "@/components/ui/card";
import { PageTransition } from "@/components/ui/page-transition";

export const metadata = { title: "Configurar conta" };

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; plano?: string; etapa?: string; nova?: string; ciclo?: string }>;
}) {
  const [session, query] = await Promise.all([
    auth.api.getSession({ headers: await headers() }),
    searchParams,
  ]);
  if (!session) redirect("/login");

  const organizationId = session.session.activeOrganizationId;
  const membership = organizationId
    ? await prisma.member.findUnique({
        where: { organizationId_userId: { organizationId, userId: session.user.id } },
        select: { organization: { select: { name: true } } },
      })
    : null;
  const profile = organizationId
    ? await prisma.companyProfile.findUnique({ where: { organizationId }, select: { id: true, trafficProfile: true } })
    : null;

  const organizationReady = Boolean(membership);
  const paid = query.checkout === "success";
  const requestedStep = Number(query.etapa);
  const initialStep = query.nova === "1"
    ? 0
    : Number.isInteger(requestedStep) && requestedStep >= 0 && requestedStep <= 2
      ? requestedStep
      : !organizationReady ? 0 : profile ? 4 : paid ? 4 : 2;

  return (
    <PageTransition>
      <main className="atm-fade-in flex min-h-screen items-start justify-center bg-background px-4 py-10 sm:py-16">
        <div className="w-full max-w-3xl">
          <Link href="/dashboard" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground ">
            ← Voltar à visão geral
          </Link>
          <div className="mb-8 flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-primary text-primary-foreground">
              <Building2 aria-hidden className="size-5" />
            </span>
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">
                {organizationReady ? `Configure ${membership?.organization.name ?? "sua organização"}` : "Vamos configurar sua conta"}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Organização, assinatura mensal via Stripe e contexto de negócio. Suas respostas
                alimentam a IA com informações do seu negócio.
              </p>
            </div>
          </div>
          {paid && (
            <div className="mb-5 rounded-lg border border-success/30 bg-success-soft p-4 text-sm text-success">
              Pagamento confirmado. A assinatura será atualizada assim que o Stripe confirmar o evento;
              você já pode concluir o perfil da empresa.
            </div>
          )}
          {query.checkout === "cancel" && (
            <div className="mb-5 rounded-lg border border-warning/30 bg-warning-soft p-4 text-sm text-warning">
              Checkout cancelado. Nenhuma cobrança foi feita — escolha um plano quando quiser.
            </div>
          )}
          <Card className="shadow-md">
            <CardContent className="p-6 pt-6">
              <OnboardingFlow
                initialStep={initialStep}
                organizationReady={organizationReady}
                initialPlan={query.plano}
                initialProfile={profile?.trafficProfile ?? null}
                initialCycle={query.ciclo === "anual" ? "annual" : "monthly"}
              />
            </CardContent>
          </Card>
          <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
            <Target aria-hidden className="size-4 text-primary" />
            <Sparkles aria-hidden className="size-4 text-primary" />
            Você pode ajustar tudo depois em Configurações.
          </p>
        </div>
      </main>
    </PageTransition>
  );
}

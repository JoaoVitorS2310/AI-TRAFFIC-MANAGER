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

export default async function WelcomePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const organizationId = session.session.activeOrganizationId;
  const membership = organizationId
    ? await prisma.member.findUnique({
        where: { organizationId_userId: { organizationId, userId: session.user.id } },
        select: { organization: { select: { name: true } } },
      })
    : null;
  const profile = organizationId
    ? await prisma.companyProfile.findUnique({ where: { organizationId }, select: { id: true } })
    : null;

  const organizationReady = Boolean(membership);
  const initialStep = !organizationReady ? 0 : profile ? 2 : 1;

  return (
    <PageTransition>
      <main className="atm-fade-in flex min-h-screen items-start justify-center bg-background px-4 py-10 sm:py-16">
        <div className="w-full max-w-3xl">
          <Link href="/dashboard" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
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
                Organização, limites e contexto de negócio. Suas respostas alimentam a IA — e nada é
                cobrado sem um gateway configurado.
              </p>
            </div>
          </div>
          <Card className="shadow-md">
            <CardContent className="p-6 pt-6">
              <OnboardingFlow initialStep={initialStep} organizationReady={organizationReady} />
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

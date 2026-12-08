import { redirect } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { Building2, Layers3, Users } from "lucide-react";
import { auth } from "@/server/auth/auth";
import { WelcomeOrgForm } from "@/components/auth/welcome-org-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageTransition } from "@/components/ui/page-transition";

export const metadata = { title: "Criar organização" };

export default async function WelcomePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  return (
    <PageTransition>
      <main className="atm-fade-in flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <div className="w-full max-w-4xl">
          <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            ← Voltar ao site
          </Link>
          <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
            <Card className="relative overflow-hidden border-primary/20 bg-primary-soft p-8">
              <div aria-hidden className="absolute -right-16 -top-16 size-64 rounded-full border-[2.5rem] border-primary/10" />
              <div className="relative">
                <span className="flex size-12 items-center justify-center rounded-sm bg-primary text-primary-foreground">
                  <Building2 aria-hidden className="size-6" />
                </span>
                <h2 className="mt-6 text-3xl font-semibold tracking-tight">Crie sua organização</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Cada organização isola seus dados, membros, contas de anúncios e plano. Você poderá
                  criar outras e alternar entre elas depois.
                </p>
                <ul className="mt-8 space-y-4 text-sm">
                  <li className="flex items-center gap-3"><Layers3 aria-hidden className="size-4 text-primary" /> Contas de anúncios separadas</li>
                  <li className="flex items-center gap-3"><Users aria-hidden className="size-4 text-primary" /> Equipe com papéis e permissões</li>
                </ul>
              </div>
            </Card>
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle>Comece aqui</CardTitle>
                <CardDescription>Informe o nome da empresa e um identificador curto.</CardDescription>
              </CardHeader>
              <CardContent>
                <WelcomeOrgForm />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </PageTransition>
  );
}

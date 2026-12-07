import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { BarChart3 } from "lucide-react";
import { auth } from "@/server/auth/auth";
import { WelcomeOrgForm } from "@/components/auth/welcome-org-form";

export const metadata = { title: "Criar organização" };

export default async function WelcomePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-8 px-6 py-12">
      <div>
        <div className="flex items-center gap-2 font-semibold">
          <BarChart3 className="size-5 text-primary" />
          AI Traffic Manager
        </div>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">Crie sua organização</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Cada organização isola seus dados, membros, contas de anúncios e planos. Você poderá criar
          outras depois.
        </p>
      </div>
      <WelcomeOrgForm />
    </main>
  );
}

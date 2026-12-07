import Link from "next/link";
import { ArrowLeft, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata = { title: "Criar conta" };

export default function SignupPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-8 px-6 py-12">
      <div>
        <div className="flex items-center gap-2 font-semibold">
          <BarChart3 className="size-5 text-primary" />
          AI Traffic Manager
        </div>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">Criar sua conta</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Depois você criará a organização que reunirá suas contas de anúncios e sua equipe.
        </p>
      </div>

      <SignupForm />

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/login">
            <ArrowLeft className="size-4" /> Já tenho conta
          </Link>
        </Button>
      </div>
    </main>
  );
}

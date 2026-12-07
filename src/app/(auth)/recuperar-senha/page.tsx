import Link from "next/link";
import { ArrowLeft, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata = { title: "Recuperar senha" };

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-8 px-6 py-12">
      <div>
        <div className="flex items-center gap-2 font-semibold">
          <BarChart3 className="size-5 text-primary" />
          AI Traffic Manager
        </div>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">Recuperar acesso</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enviaremos um link para redefinir sua senha. Por segurança, não informamos se o e-mail
          existe na plataforma.
        </p>
      </div>

      <ForgotPasswordForm />

      <Button variant="ghost" size="sm" asChild className="w-fit">
        <Link href="/login">
          <ArrowLeft className="size-4" /> Voltar para login
        </Link>
      </Button>
    </main>
  );
}

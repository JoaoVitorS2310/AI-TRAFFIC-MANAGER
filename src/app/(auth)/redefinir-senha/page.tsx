import Link from "next/link";
import { ArrowLeft, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata = { title: "Redefinir senha" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-8 px-6 py-12">
      <div>
        <div className="flex items-center gap-2 font-semibold">
          <BarChart3 className="size-5 text-primary" />
          AI Traffic Manager
        </div>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">Nova senha</h1>
        <p className="mt-2 text-sm text-muted-foreground">Escolha uma senha com pelo menos 8 caracteres.</p>
      </div>

      <ResetPasswordForm token={token ?? ""} />

      <Button variant="ghost" size="sm" asChild className="w-fit">
        <Link href="/login">
          <ArrowLeft className="size-4" /> Voltar para login
        </Link>
      </Button>
    </main>
  );
}

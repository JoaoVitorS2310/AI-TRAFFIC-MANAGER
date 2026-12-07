import Link from "next/link";
import { ArrowLeft, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  const safeCallback =
    callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/dashboard";

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-8 px-6 py-12">
      <div>
        <div className="flex items-center gap-2 font-semibold">
          <BarChart3 className="size-5 text-primary" />
          AI Traffic Manager
        </div>
        <h1 className="mt-8 text-3xl font-semibold tracking-tight">Bem-vindo de volta</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Entre com sua conta para acessar o painel da sua organização.
        </p>
      </div>

      <LoginForm callbackUrl={safeCallback} />

      <Button variant="ghost" size="sm" asChild className="w-fit">
        <Link href="/">
          <ArrowLeft className="size-4" /> Voltar
        </Link>
      </Button>
    </main>
  );
}

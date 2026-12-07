import Link from "next/link";
import { ArrowLeft, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StagePlaceholder } from "@/components/layout/stage-placeholder";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 px-6 py-12">
      <div className="flex items-center gap-2 font-semibold">
        <BarChart3 className="size-5 text-primary" />
        AI Traffic Manager
      </div>
      <StagePlaceholder
        title="Login em implementação"
        stage="Etapa 3 de 10 · Autenticação"
        description="O formulário de acesso, cadastro, recuperação de senha e as organizações serão implementados na próxima etapa. Nenhuma conta pode ser criada ainda."
      />
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/">
            <ArrowLeft className="size-4" /> Voltar
          </Link>
        </Button>
        <Link href="/recuperar-senha" className="underline underline-offset-4">
          Esqueci minha senha
        </Link>
      </div>
    </main>
  );
}

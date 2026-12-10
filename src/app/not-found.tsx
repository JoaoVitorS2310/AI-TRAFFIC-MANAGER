import type { Metadata } from "next";
import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = {
  title: "Página não encontrada",
  description: "O endereço acessado não existe no AI Traffic Manager.",
};

export default function NotFound() {
  return (
    <main
      id="conteudo-principal"
      className="mx-auto flex min-h-[70svh] max-w-xl flex-col justify-center px-6 py-16"
    >
      <EmptyState
        icon={Compass}
        title="Página não encontrada"
        description="O endereço que você abriu não existe ou foi movido. Volte ao início para continuar."
        action={
          <Button asChild>
            <Link href="/">Ir para o início</Link>
          </Button>
        }
      />
    </main>
  );
}

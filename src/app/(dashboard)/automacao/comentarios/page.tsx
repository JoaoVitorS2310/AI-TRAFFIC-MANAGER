import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Automação de comentários" };

const modes = [
  {
    name: "Automático",
    description:
      "As respostas seriam publicadas sem revisão prévia, somente depois de você optar por esse modo.",
  },
  {
    name: "Aprovação",
    description: "Cada resposta esperaria sua confirmação antes de ser publicada.",
  },
  {
    name: "Desativado",
    description: "Nenhuma resposta é publicada. É o estado atual desta funcionalidade.",
  },
];

export default function ComentariosPage() {
  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Automação de comentários"
          description="Como a resposta aos comentários funcionaria quando a integração estiver disponível."
        />
        <Card className="divide-y divide-border px-5 sm:px-6">
          {modes.map((mode) => (
            <div key={mode.name} className="flex flex-col gap-1 py-4 sm:flex-row sm:gap-6">
              <p className="w-32 shrink-0 text-sm font-semibold">{mode.name}</p>
              <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                {mode.description}
              </p>
            </div>
          ))}
        </Card>
        <EmptyState
          icon={MessageCircle}
          title="Nenhuma automação ativa"
          description="A ativação depende de permissão para comentários e de um aviso automático do Instagram quando um comentário chega. Nada é ativado nesta fase."
          action={
            <Button variant="outline" size="sm" asChild>
              <Link href="/conta/meta" transitionTypes={["nav-forward"]}>Ver conexões</Link>
            </Button>
          }
        />
      </div>
    </PageTransition>
  );
}

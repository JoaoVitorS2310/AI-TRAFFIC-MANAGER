import Link from "next/link";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Meu público" };

export default function PublicoPage() {
  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Meu público"
          description="Um panorama agregado de quem interage com o seu perfil."
        />
        <EmptyState
          icon={Users}
          title="Aguardando autorização do Instagram"
          description="Os dados agregados de público aparecem aqui depois que você autorizar o Instagram com permissão para ler insights. Não exibimos a identidade de pessoas."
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

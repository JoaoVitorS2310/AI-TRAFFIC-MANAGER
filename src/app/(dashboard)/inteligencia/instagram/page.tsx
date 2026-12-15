import Link from "next/link";
import { Camera, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Tabs, type TabItem } from "@/components/ui/tabs";

export const metadata = { title: "Inteligência do Instagram" };

const tabs: TabItem[] = [
  {
    value: "perfil",
    label: "Análise do perfil",
    content: (
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
        A análise do perfil depende da leitura oficial de dados do Instagram, com uma conta
        profissional autorizada. Nada é exibido enquanto essa autorização não existir.
      </p>
    ),
  },
  {
    value: "conteudo",
    label: "Conteúdo",
    content: (
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
        O histórico de publicações e suas métricas dependem da API oficial do Instagram e das
        permissões de insights. Esta fase ainda não faz essa leitura.
      </p>
    ),
  },
  {
    value: "concorrentes",
    label: "Concorrentes",
    content: (
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
        Só seriam exibidos dados públicos e autorizados de outras contas. Estimativas e dados
        indisponíveis ficariam rotulados como tal.
      </p>
    ),
  },
  {
    value: "oportunidades",
    label: "Oportunidades",
    content: (
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
        As sugestões usarão a descrição do seu negócio e os dados autorizados do Instagram.
        Enquanto não há conexão, não há recomendações.
      </p>
    ),
  },
];

export default function InstagramInteligenciaPage() {
  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Inteligência do Instagram"
          description="Os recursos desta área dependem da conexão com o Instagram e das permissões de leitura."
        />
        <Tabs items={tabs} defaultValue="perfil" />
        <EmptyState
          icon={Camera}
          title="Conexão com o Instagram pendente"
          description="Esta área ainda não consulta a API oficial do Instagram. Ela será ativada quando a integração e as permissões estiverem disponíveis, com dados agregados e autorizados."
          action={
            <Button variant="outline" size="sm" asChild>
              <Link href="/conta/meta" transitionTypes={["nav-forward"]}>Ver conexões</Link>
            </Button>
          }
        />
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Sparkles aria-hidden className="size-3.5 text-primary" />
          A inteligência daqui usa os dados permitidos da sua conta, nunca uma simulação.
        </p>
      </div>
    </PageTransition>
  );
}

import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Conectar Meta Ads" };

const steps = [
  {
    title: "Crie um aplicativo no Meta for Developers",
    text: "Acesse developers.facebook.com, crie um aplicativo do tipo Business e adicione o produto Login do Facebook.",
  },
  {
    title: "Configure o OAuth",
    text: "Em Configurações Básicas, defina o domínio do app. Em Login do Facebook, cadastre o URI de redirecionamento exibido no painel de integração.",
  },
  {
    title: "Solicite as permissões corretas",
    text: "Peça ads_read para ler campanhas e métricas. Ads_management só é necessário se você quiser executar alterações aprovadas.",
  },
  {
    title: "Autorize sua conta de anúncios",
    text: "Use o botão Conectar conta no painel. Você será levado ao Meta, aprovará as permissões e retornará automaticamente.",
  },
  {
    title: "Sincronize os dados",
    text: "Com a conexão ativa, informe o ID da conta de anúncios (sem o prefixo act_) e sincronize os últimos 30 dias.",
  },
];

export default function MetaAdsHelpPage() {
  return (
    <PageTransition>
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <PageHeader
          title="Como conectar sua conta do Meta Ads"
          description="Tutorial passo a passo para autorizar o acesso aos dados das suas campanhas."
          breadcrumb={[{ label: "Ajuda" }, { label: "Meta Ads" }]}
        />
        <Card className="atm-surface">
          <CardHeader>
            <CardTitle>Antes de começar</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            A integração usa OAuth oficial. O token é cifrado no servidor, nunca exibido na tela ou em logs. Sem as credenciais do aplicativo Meta configuradas no ambiente, a conexão não é criada — não simulamos uma integração funcionando.
          </CardContent>
        </Card>
        <ol className="flex flex-col gap-3">
          {steps.map((step, index) => (
            <li key={step.title} className="ctrl-card flex gap-4 p-5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-sm font-semibold text-primary">{index + 1}</span>
              <div>
                <p className="font-medium">{step.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-3">
          <Link href="/settings" className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground">
            Ir para integração <ExternalLink aria-hidden className="size-4" />
          </Link>
          <Link href="/settings" className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-5 text-sm text-muted-foreground">
            <ArrowLeft aria-hidden className="size-4" /> Voltar
          </Link>
        </div>
      </div>
    </PageTransition>
  );
}

import Link from "next/link";
import { AlertTriangle, ArrowLeft, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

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
        <Card className="atm-surface border-warning/30">
          <CardHeader className="flex-row items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-warning">
              <AlertTriangle aria-hidden className="size-4" />
            </span>
            <CardTitle>Se aparecer “um app deve fazer parte desse portfólio empresarial”</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground">
            <p>Isso acontece na tela <strong className="text-foreground">Usuários do sistema</strong> quando o portfólio ainda não tem nenhum aplicativo vinculado. O botão “Adicionar” fica bloqueado até você vincular um app.</p>
            <ol className="mt-4 flex flex-col gap-3">
              <li className="flex gap-3">
                <span aria-hidden className="font-semibold text-primary">1.</span>
                <span>No Business Suite, abra <strong className="text-foreground">Configurações do negócio → Aplicativos</strong>.</span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="font-semibold text-primary">2.</span>
                <span>Clique em <strong className="text-foreground">Adicionar</strong> e escolha <strong className="text-foreground">Criar um aplicativo</strong> ou <strong className="text-foreground">Adicionar um aplicativo existente</strong> — use o mesmo app do Meta for Developers.</span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="font-semibold text-primary">3.</span>
                <span>Volte em <strong className="text-foreground">Usuários do sistema</strong>. Agora o botão “Adicionar” já funciona.</span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden className="font-semibold text-primary">4.</span>
                <span>Crie o usuário, atribua o app e a conta de anúncios, e gere o token com os escopos <strong className="text-foreground">ads_read</strong> e, se quiser executar alterações, <strong className="text-foreground">ads_management</strong>.</span>
              </li>
            </ol>
            <Alert variant="info" className="mt-5">
              Na maioria dos casos você nem precisa de usuário do sistema: com o app configurado, use o botão <strong>Conectar conta</strong> em Configurações. Ele faz o OAuth e guarda o token cifrado automaticamente.
            </Alert>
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
          <Link href="/conta/meta" className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground">
            Ir para integração <ExternalLink aria-hidden className="size-4" />
          </Link>
          <Link href="/conta/meta" className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-5 text-sm text-muted-foreground">
            <ArrowLeft aria-hidden className="size-4" /> Voltar
          </Link>
        </div>
      </div>
    </PageTransition>
  );
}

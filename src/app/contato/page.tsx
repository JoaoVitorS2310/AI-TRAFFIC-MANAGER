import type { Metadata } from "next";
import { CircleHelp, MessagesSquare, ShieldCheck, UserRound } from "lucide-react";
import {
  FeatureCard,
  InlineLink,
  PublicShell,
  SectionHeading,
  TransparencyNote,
} from "@/components/marketing/public-shell";

export const metadata: Metadata = {
  title: "Como receber ajuda — AI Traffic Manager",
  description:
    "O atendimento é feito dentro da própria organização, pelo administrador da conta. Veja os canais disponíveis na plataforma e o tutorial de Meta Ads.",
  alternates: { canonical: "/contato" },
  openGraph: {
    title: "Como receber ajuda — AI Traffic Manager",
    description: "Atendimento dentro da organização e tutorial de configuração da Meta Ads.",
    url: "/contato",
    locale: "pt_BR",
    siteName: "AI Traffic Manager",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "AI Traffic Manager" }],
  },
};

export default function ContatoPage() {
  return (
    <PublicShell
      eyebrow="Ajuda e atendimento"
      title="Como receber ajuda"
      description="Cada organização tem seu próprio administrador e seus próprios dados. O atendimento acontece dentro da plataforma, sem misturar informações entre contas."
    >
      <section aria-label="Canais disponíveis" className="grid gap-4 md:grid-cols-3">
        <FeatureCard
          icon={UserRound}
          title="Fale com o administrador"
          description="Quem administra a sua organização é o responsável pelo acesso, pelos membros e pelas decisões sobre a conta. Use o canal de atendimento combinado com ele."
        />
        <FeatureCard
          icon={MessagesSquare}
          title="Assistente no painel"
          description="Membros com acesso podem conversar com a IA sobre as métricas da própria organização, sempre no contexto do diagnóstico."
          tone="success"
        />
        <FeatureCard
          icon={CircleHelp}
          title="Tutorial de Meta Ads"
          description="O guia interno explica OAuth, escopos, sincronização e o que fazer quando a conexão expira ou é revogada."
          tone="warning"
        />
      </section>

      <section className="mt-20">
        <SectionHeading
          eyebrow="Acesso"
          title="Entre ou crie sua organização"
          description="Depois de entrar, use o menu Configurações para ver o plano, os membros e o estado da integração."
        />
        <div className="flex flex-wrap items-center gap-5">
          <InlineLink href="/login">Entrar</InlineLink>
          <InlineLink href="/cadastro">Criar conta</InlineLink>
          <InlineLink href="/dashboard">Abrir o painel</InlineLink>
          <InlineLink href="/ajuda/meta-ads">Abrir o tutorial</InlineLink>
        </div>
      </section>

      <TransparencyNote>
        Não publicamos telefone, endereço ou e-mail de atendimento sem que você tenha definido esses
        canais. Nenhuma mensagem é enviada a partir desta página; ela apenas aponta para os recursos
        que já existem na plataforma.
      </TransparencyNote>

      <p className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
        <ShieldCheck aria-hidden className="size-4 text-primary" />
        Seus dados ficam separados por organização e o acesso é controlado por papel.
      </p>
    </PublicShell>
  );
}

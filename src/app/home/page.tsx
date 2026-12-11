import Link from "next/link";
import type { Metadata } from "next";
import {
  Bot,
  ChartNoAxesCombined,
  FileText,
  PlugZap,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  FeatureCard,
  InlineLink,
  PublicShell,
  SectionHeading,
  TransparencyNote,
} from "@/components/marketing/public-shell";

export const metadata: Metadata = {
  title: "AI Traffic Manager — tráfego pago com leitura clara",
  description:
    "Conecte sua conta Meta Ads, entenda as métricas e decida com segurança. A IA explica cada achado e pede aprovação antes de qualquer mudança.",
  alternates: { canonical: "/home" },
  openGraph: {
    title: "AI Traffic Manager — tráfego pago com leitura clara",
    description:
      "Campanhas Meta Ads, métricas consolidadas e diagnósticos de IA com aprovação humana.",
    url: "/home",
    locale: "pt_BR",
    siteName: "AI Traffic Manager",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "AI Traffic Manager" }],
  },
};

export default function HomeInstitutionalPage() {
  return (
    <PublicShell
      eyebrow="Plataforma de tráfego pago"
      title="Tráfego pago com leitura clara"
      description="Conecte sua conta Meta Ads, entenda o que cada número significa e decida com segurança. A IA diagnostica e propõe; nenhuma alteração acontece sem a sua aprovação."
    >
      <section aria-label="Como funciona" className="grid gap-4 md:grid-cols-3">
        <FeatureCard
          icon={PlugZap}
          title="Conecte"
          description="Autorize sua conta pelo OAuth oficial da Meta. Os tokens ficam cifrados no servidor e você pode desconectar quando quiser."
        />
        <FeatureCard
          icon={ChartNoAxesCombined}
          title="Entenda"
          description="Investimento, leads, CPL, CTR, CPC, CPM e geografia em um só lugar. Cada diagnóstico mostra a evidência numérica que o originou."
          tone="success"
        />
        <FeatureCard
          icon={ShieldCheck}
          title="Decida"
          description="A IA propõe ajustes, mas a aprovação é humana. Você revisa, decide e acompanha o histórico de cada mudança."
          tone="warning"
        />
      </section>

      <section className="mt-20">
        <SectionHeading
          eyebrow="Capacidades"
          title="O que você pode fazer"
          description="Ferramentas pensadas para o dia a dia de quem gere campanhas de Meta Ads."
        />
        <div className="grid gap-4 md:grid-cols-2">
          <FeatureCard
            icon={Bot}
            title="Insights da IA"
            description="Diagnósticos salvos por campanha, com severidade, evidência e recomendação. O modo determinístico funciona sem chave de modelo; com Gemini, as explicações são refinadas."
          />
          <FeatureCard
            icon={SlidersHorizontal}
            title="Otimizações com aprovação"
            description="Propostas com valores antes/depois, limites por plano e registro de quem decidiu. A execução automática vem desligada por configuração."
          />
          <FeatureCard
            icon={FileText}
            title="Relatórios"
            description="Resumos semanais e mensais com snapshot imutável e exportação em PDF, sujeitos aos limites do plano."
          />
          <FeatureCard
            icon={ShieldCheck}
            title="Organizações separadas"
            description="Membros, contas de anúncios, conversas e dados ficam isolados por organização, com papéis owner, admin, member e viewer."
          />
        </div>
      </section>

      <TransparencyNote>
        Antes de conectar uma conta da Meta, os números exibidos são de demonstração e estão
        rotulados como tal. A conexão real depende das credenciais configuradas. Nenhum resultado
        é prometido.
      </TransparencyNote>

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <Button asChild size="lg">
          <Link href="/cadastro">Criar conta</Link>
        </Button>
        <InlineLink href="/servicos">Ver capacidades</InlineLink>
        <InlineLink href="/sobre">Conheça o produto</InlineLink>
        <InlineLink href="/dashboard">Ir para o painel</InlineLink>
      </div>
    </PublicShell>
  );
}

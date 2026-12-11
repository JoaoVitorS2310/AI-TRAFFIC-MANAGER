import type { Metadata } from "next";
import {
  Eye,
  Fingerprint,
  Hand,
  Layers3,
  ScanSearch,
} from "lucide-react";
import {
  FeatureCard,
  InlineLink,
  PublicShell,
  SectionHeading,
  TransparencyNote,
} from "@/components/marketing/public-shell";

export const metadata: Metadata = {
  title: "Sobre o produto — AI Traffic Manager",
  description:
    "Os princípios por trás da AI Traffic Manager: humano decide, evidência antes de afirmação, transparência sobre origem, isolamento por organização e explicabilidade.",
  alternates: { canonical: "/sobre" },
  openGraph: {
    title: "Sobre o produto — AI Traffic Manager",
    description: "IA de tráfego pago que explica, com o humano no controle.",
    url: "/sobre",
    locale: "pt_BR",
    siteName: "AI Traffic Manager",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "AI Traffic Manager" }],
  },
};

const principles = [
  {
    icon: Hand,
    title: "Humano decide",
    description:
      "A IA recomenda, nunca executa sem aprovação. Toda alteração passa por revisão de um usuário autorizado.",
  },
  {
    icon: ScanSearch,
    title: "Evidência antes de afirmação",
    description:
      "Números vêm de métricas persistidas. O que não está nos dados é tratado como hipótese ou como pergunta.",
  },
  {
    icon: Eye,
    title: "Transparência sobre origem",
    description:
      "Dado fictício é rotulado como demonstração. Integração real depende de credencial fornecida e configurada.",
  },
  {
    icon: Layers3,
    title: "Isolamento por organização",
    description:
      "Dados, membros, contas de anúncios e plano pertencem à organização e não se misturam entre contas.",
  },
  {
    icon: Fingerprint,
    title: "Explicabilidade",
    description:
      "Recomendação conecta evidência, diagnóstico, decisão e registro de auditoria em um único fluxo.",
  },
] as const;

export default function SobrePage() {
  return (
    <PublicShell
      eyebrow="Sobre o produto"
      title="Explicar antes de prometer"
      description="A AI Traffic Manager é uma plataforma de gestão de tráfego pago em português brasileiro. O objetivo é tornar o raciocínio por trás de cada recomendação auditável e manter o humano no controle."
    >
      <section aria-label="Princípios" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {principles.map((principle) => (
          <FeatureCard
            key={principle.title}
            icon={principle.icon}
            title={principle.title}
            description={principle.description}
          />
        ))}
      </section>

      <section className="mt-20">
        <SectionHeading
          eyebrow="Como funciona na prática"
          title="Da métrica à decisão"
          description="O fluxo foi desenhado para que você consiga responder: o que aconteceu, por que aconteceu e o que fazer em seguida."
        />
        <ol className="grid gap-4 md:grid-cols-3">
          {[
            "Métricas consolidadas por campanha, com origem identificada.",
            "Diagnóstico com evidência numérica e hipóteses separadas dos fatos.",
            "Proposta revisada e aprovada por você, com histórico da decisão.",
          ].map((step, index) => (
            <li
              key={step}
              className="atm-surface-raised rounded-2xl border border-border/80 p-6 shadow-[var(--atm-shadow-sm)]"
            >
              <span aria-hidden className="atm-brand-text atm-numeric text-3xl font-semibold">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <TransparencyNote>
        O produto não promete resultado, conversão ou prazo. Recursos que dependem de serviços
        externos — Meta Ads, provedor de IA, e-mail e cobrança — só são apresentados como reais
        depois de configurados.
      </TransparencyNote>

      <div className="mt-8 flex flex-wrap items-center gap-5">
        <InlineLink href="/ajuda/meta-ads">Tutorial de Meta Ads</InlineLink>
        <InlineLink href="/servicos">Capacidades e planos</InlineLink>
        <InlineLink href="/contato">Como receber ajuda</InlineLink>
        <InlineLink href="/home">Voltar ao início</InlineLink>
      </div>
    </PublicShell>
  );
}

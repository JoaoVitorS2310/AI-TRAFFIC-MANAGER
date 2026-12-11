import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import {
  InlineLink,
  PublicShell,
  SectionHeading,
  TransparencyNote,
} from "@/components/marketing/public-shell";

type Guide = {
  slug: string;
  title: string;
  kind: string;
  summary: string;
};

const guides: Guide[] = [
  {
    slug: "cpl",
    title: "CPL: o que o custo por lead diz",
    kind: "Métrica",
    summary:
      "CPL é investimento dividido pelo número de leads. Entenda por que um CPL baixo, sozinho, não prova qualidade.",
  },
  {
    slug: "ctr",
    title: "CTR: cliques, impressões e fadiga",
    kind: "Métrica",
    summary:
      "CTR é cliques divididos por impressões. A queda ao longo do tempo pode indicar desgaste do criativo — mas a frequência é necessária para confirmar.",
  },
  {
    slug: "aprovacao-humana",
    title: "Por que toda mudança pede aprovação",
    kind: "Processo",
    summary:
      "A IA diagnostica e propõe. A decisão, a execução e o registro ficam com uma pessoa autorizada da organização.",
  },
];

export const metadata: Metadata = {
  title: "Guias de tráfego pago — AI Traffic Manager",
  description:
    "Guias curtos sobre CPL, CTR e aprovação humana, baseados no playbook de tráfego pago usado pela IA da plataforma.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Guias de tráfego pago — AI Traffic Manager",
    description: "Conceitos de Meta Ads explicados sem promessa de resultado.",
    url: "/blog",
    locale: "pt_BR",
    siteName: "AI Traffic Manager",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "AI Traffic Manager" }],
  },
};

export default function BlogPage() {
  return (
    <PublicShell
      eyebrow="Aprenda"
      title="Guias de tráfego pago"
      description="Conceitos curtos e diretos, derivados do mesmo playbook usado pela IA da plataforma. Sem promessa de resultado e sem número inventado."
    >
      <SectionHeading
        eyebrow="Conteúdo"
        title="Comece por aqui"
        description="Cada guia explica a métrica, o que ela permite concluir e que dado falta para confirmar uma hipótese."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {guides.map((guide) => (
          <article
            key={guide.slug}
            className="atm-surface-raised flex h-full flex-col rounded-2xl border border-border/80 p-6 shadow-[var(--atm-shadow-sm)]"
          >
            <p className="atm-kicker">{guide.kind}</p>
            <h3 className="mt-3 text-lg font-semibold tracking-tight">{guide.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
              {guide.summary}
            </p>
            <p className="mt-6">
              <InlineLink href={`/blog/${guide.slug}`}>Ler guia</InlineLink>
            </p>
          </article>
        ))}
      </div>

      <TransparencyNote>
        Estes guias são educativos. Não apresentam caso de sucesso, taxa de conversão, prazo ou
        promessa de melhoria de resultado.
      </TransparencyNote>

      <p className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
        <BookOpen aria-hidden className="size-4 text-primary" />
        Para configurar a integração, veja o{" "}
        <InlineLink href="/ajuda/meta-ads">tutorial de Meta Ads</InlineLink>.
      </p>
    </PublicShell>
  );
}

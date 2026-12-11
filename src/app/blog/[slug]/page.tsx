import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PublicShell, TransparencyNote } from "@/components/marketing/public-shell";

type Guide = {
  slug: string;
  title: string;
  lead: string;
  sections: Array<{ heading: string; body: string }>;
  caveat: string;
};

/** Conteúdo derivado do playbook real em src/server/ai/prompt.ts. */
const guides: Guide[] = [
  {
    slug: "cpl",
    title: "CPL: o que o custo por lead diz",
    lead: "CPL é investimento dividido pelo número de leads. É uma métrica de eficiência de captura, não de qualidade do lead.",
    sections: [
      {
        heading: "A fórmula",
        body: "CPL = investimento ÷ leads. Se os dados disponíveis não trazem investimento ou leads, o CPL não pode ser calculado — e a plataforma diz isso em vez de estimar.",
      },
      {
        heading: "Como interpretar",
        body: "Um CPL alto pode vir de criativo desgastado, página com baixa conversão, público saturado ou tráfego de baixa intenção. Separar fato de hipótese é parte do diagnóstico.",
      },
      {
        heading: "O que falta para concluir",
        body: "Leads baratos não significam leads bons. Qualidade depende de dados posteriores à captura, como resposta no WhatsApp, qualificação e venda. Se esses dados não existem, a recomendação é coletá-los.",
      },
    ],
    caveat: "Nenhuma alteração de orçamento é executada automaticamente a partir de um CPL alto.",
  },
  {
    slug: "ctr",
    title: "CTR: cliques, impressões e fadiga",
    lead: "CTR é cliques divididos por impressões. Mostra o quanto a combinação de criativo, copy e oferta despertou interesse.",
    sections: [
      {
        heading: "A fórmula",
        body: "CTR = cliques ÷ impressões. Sem impressões registradas, não há como calcular a taxa.",
      },
      {
        heading: "Queda ao longo do tempo",
        body: "Um CTR que diminui pode indicar fadiga do criativo. Para confirmar, é preciso acompanhar a evolução por dia e a frequência — se o painel não mostra esses dados, a conclusão permanece hipótese.",
      },
      {
        heading: "Antes de mexer no orçamento",
        body: "Compare anúncios pelo CTR e pelo CPL disponíveis. Testar variações do formato que funciona costuma ser mais informativo do que redistribuir investimento às cegas.",
      },
    ],
    caveat: "A plataforma propõe testes de criativo, mas não pausa nem substitui anúncios sem aprovação.",
  },
  {
    slug: "aprovacao-humana",
    title: "Por que toda mudança pede aprovação",
    lead: "O papel da IA é explicar e propor. A decisão sobre uma campanha pertence a uma pessoa autorizada da organização.",
    sections: [
      {
        heading: "Fluxo de decisão",
        body: "Cada proposta mostra o valor atual, o valor sugerido, o motivo e os limites do plano verificados. Quem aprova fica registrado no histórico de auditoria.",
      },
      {
        heading: "Limites e reversão",
        body: "Alterações de orçamento respeitam percentual e valor absoluto por plano. Quando a operação é tecnicamente suportada, o rollback guarda o estado anterior.",
      },
      {
        heading: "Execução desligada por padrão",
        body: "Mesmo com uma proposta aprovada, a escrita na Meta depende de configuração explícita, plano que permita a execução e escopo de gerenciamento concedido no OAuth.",
      },
    ],
    caveat: "Sem essas condições, a proposta permanece como recomendação — nada é aplicado.",
  },
];

/** Só os três guias conhecidos são rotas válidas; qualquer outro slug é 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return guides.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = guides.find((item) => item.slug === slug);
  // Streaming responde 200 quando notFound() acontece depois do primeiro chunk.
  // Marcar noindex aqui garante que um slug inválido nunca seja indexado.
  if (!guide) {
    return {
      title: "Guia não encontrado",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${guide.title} — Guias AI Traffic Manager`,
    description: guide.lead,
    alternates: { canonical: `/blog/${guide.slug}` },
    openGraph: {
      title: guide.title,
      description: guide.lead,
      url: `/blog/${guide.slug}`,
      locale: "pt_BR",
      siteName: "AI Traffic Manager",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: guide.title }],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = guides.find((item) => item.slug === slug);
  if (!guide) notFound();

  return (
    <PublicShell eyebrow="Guia" title={guide.title} description={guide.lead}>
      <article className="atm-surface-raised max-w-3xl rounded-2xl border border-border/80 p-6 shadow-[var(--atm-shadow-sm)] sm:p-8">
        {guide.sections.map((section) => (
          <section key={section.heading} className="mb-8 last:mb-0">
            <h2 className="text-xl font-semibold tracking-tight">{section.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{section.body}</p>
          </section>
        ))}
        <TransparencyNote>{guide.caveat}</TransparencyNote>
      </article>

      <p className="mt-8">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          <ArrowLeft aria-hidden className="size-4" /> Voltar aos guias
        </Link>
      </p>
    </PublicShell>
  );
}

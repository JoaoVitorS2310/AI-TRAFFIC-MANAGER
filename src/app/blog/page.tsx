import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  date: string;
};

export const metadata = {
  title: "Blog - AI Traffic Manager",
  description:
    "Leia artigos sobre gestão de tráfego pago, estratégias de Meta Ads, Google Ads, SEO e insights de IA para marketing. Mantenha suas campanhas sempre otimizadas com as últimas tendências.",
  keywords: ["AI Traffic Manager", "blog", "tráfego pago", "Meta Ads", "Google Ads", "SEO"],
  openGraph: {
    title: "Blog - AI Traffic Manager",
    description:
      "Leia artigos sobre gestão de tráfego pago, estratégias de Meta Ads, Google Ads, SEO e insights de IA para marketing. Mantenha suas campanhas sempre otimizadas com as últimas tendências.",
    url: "/blog",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "AI Traffic Manager - Blog",
      },
    ],
    locale: "pt_BR",
    siteName: "AI Traffic Manager",
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog - AI Traffic Manager",
    description:
      "Leia artigos sobre gestão de tráfego pago, estratégias de Meta Ads, Google Ads e SEO e insights de IA para marketing. Mantenha suas campanhas sempre otimizadas com as últimas tendências.",
  },
};

export default function BlogPage() {
  const posts = [
    {
      id: "1",
      title: "5 Erros Comuns em Suas Campanhas Meta Ads",
      date: "24 de novembro de 2024",
      excerpt:
        "Descubra os erros mais frequentes que estão fazendo seu orçamento ser desperdiçado e como corrigi-los com inteligência artificial.",
    },
    {
      id: "2",
      title: "Como o IA está Transformando o Google Ads em 2024",
      date: "10 de novembro de 2024",
      excerpt:
        "As últimas novidades em automação de lances e estratégias inteligentes para maximizar seu retorno em campanhas de busca.",
    },
    {
      id: "3",
      title: "SEO Técnico: O Guia Completo para Iniciantes",
      date: "27 de outubro de 2024",
      excerpt:
        "Tudo o que você precisa saber sobre otimização técnica para melhorar seu ranqueamento orgânico e atrair tráfego qualificado.",
    },
  ];

  return (
    <main className="min-h-screen bg-background">
      <section className="atm-hero py-20 sm:py-32 lg:py-40 bg-gradient-to-b from-background via-mixed to-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="Blog AI Traffic Manager"
            description="Artigos sobre gestão de tráfego pago e estratégias de marketing digital"
          />
          <div className="mt-8 space-y-6">
            {posts.map((post) => (
              <div key={post.id} className="p-6 rounded-2xl bg-card border border-border/50 hover:hover:bg-card/80 transition-colors">
                <div className="flex flex-col gap-3">
                  <h3 className="text-lg font-semibold">{post.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    <span>{post.date}</span>
                  </p>
                  <p className="text-muted-foreground/70 line-clamp-3">
                    {post.excerpt}
                  </p>
                  <Link
                    href={`/blog/${post.id}`}
                    className="text-primary underline-offset-4 hover:text-primary/90 transition-colors"
                  >
                    Ler artigo completo
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 pt-12 border-t border-border/50">
            <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">
              Categorias Populares
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <span className="text-xs text-muted-foreground/60">Meta Ads</span>
              <span className="text-xs text-muted-foreground/60">Google Ads</span>
              <span className="text-xs text-muted-foreground/60">SEO</span>
              <span className="text-xs text-muted-foreground/60">Estratégia</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
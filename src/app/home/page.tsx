import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusPill } from "@/components/ui/status-pill";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = {
  title: "AI Traffic Manager — Gestão inteligente de tráfego pago",
  description:
    "Gestão inteligente de tráfego pago em Goiânia: campanhas Meta Ads, métricas consolidadas e diagnósticos de IA com aprovação humana. Aumente seu ROI com campanhas otimizadas.",
  keywords: ["tráfego pago", "Meta Ads", "Goiânia", "gestão de campanhas", "IA para marketing"],
  openGraph: {
    title: "AI Traffic Manager — Gestão inteligente de tráfego pago",
    description:
      "Gestão inteligente de tráfego pago em Goiânia: campanhas Meta Ads, métricas consolidadas e diagnósticos de IA com aprovação humana.",
    url: "/",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "AI Traffic Manager - Gestão inteligente de tráfego pago",
      },
    ],
    locale: "pt_BR",
    siteName: "AI Traffic Manager",
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Traffic Manager — Gestão inteligente de tráfego pago",
    description:
      "Gestão inteligente de tráfego pago em Goiânia: campanhas Meta Ads, métricas consolidadas e diagnósticos de IA com aprovação humana.",
  },
};

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="atm-hero py-20 sm:py-32 lg:py-40 bg-gradient-to-b from-background via-mixed to-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="Sua empresa, resultados garantidos"
            description="Análise baseada em IA, gestão de tráfego pago transparente e otimização contínua com diagnóstico semanal"
          />
          <div className="mt-8 sm:mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* CTA */}
            <div>
              <Button asChild variant="primary" size="lg" className="flex items-center gap-2">
                <Link
                  href="/contato"
                  className="flex items-center gap-2 text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <svg
                    className="size-4"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Solicitar Orçamento
                </Link>
              </Button>
              <p className="mt-4 text-sm text-muted-foreground/70">
                Get a personalized analysis of your campaigns in 24h
              </p>
            </div>

            {/* Services Grid */}
            <div>
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">
                Nossos serviços
              </h3>
              <div className="space-y-3">
                <Card>
                  <CardHeader>
                    <CardTitle>Gestão de Meta Ads</CardTitle>
                    <CardDescription>
                      Otimização contínua com diagnóstico semanal e sugestões de IA para melhorar seu ROI
                    </CardDescription>
                  </CardHeader>
                  <StatusPill label="ATIVO" tone="success" />
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Google Ads</CardTitle>
                    <CardDescription>
                      Campanhas de busca e display com segmentação inteligente e ajustes em tempo real
                    </CardDescription>
                  </CardHeader>
                  <StatusPill label="ATIVO" tone="success" />
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>SEO Técnico</CardTitle>
                    <CardDescription>
                      Otimização de estrutura, velocidade e conteúdo para ranqueamento orgânico sustentável
                    </CardDescription>
                  </CardHeader>
                  <StatusPill label="EM ANÁLISE" tone="neutral" />
                </Card>
              </div>
            </div>
          </div>

          {/* Social Proof */}
          <div className="mt-16 sm:mt-20 pt-16 border-t border-border/50">
            <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">
              Por que escolher a AI Traffic Manager
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-sm text-muted-foreground/70">+50 campanhas gerenciadas</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground/70">94% taxa de retenção</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground/70">Diagnóstico IA em 24h</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground/70">Suporte humano especializado</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-24 sm:py-32 lg:py-40 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-primary-soft flex items-center justify-center mb-4">
                <svg
                  className="size-6 text-primary"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 3l6.06 8.94L21 8l-5.94 13.9L12 22l-8-5.94L3 8l5.94-13.9L12 3ZM12 8l2 4 4 6-6 2-4-6-4 6 6-2Z" />
                </svg>
              </div>
              <h4 className="text-xl font-semibold mb-2">Diagnóstico IA</h4>
              <p className="text-sm text-muted-foreground/70">
                Análise completa das suas campanhas com inteligência artificial em até 24 horas
              </p>
            </div>

            <div>
              <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center mb-4">
                <svg
                  className="size-6 text-secondary"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 3l6.06 8.94L21 8l-5.94 13.9L12 22l-8-5.94L3 8l5.94-13.9L12 3ZM12 8l2 4 4 6-6 2-4-6-4 6 6-2Z" />
                </svg>
              </div>
              <h4 className="text-xl font-semibold mb-2">Otimização Contínua</h4>
              <p className="text-sm text-muted-foreground/70">
                Ajustes semanais baseados em dados de performance e sugestões de IA
              </p>
            </div>

            <div>
              <div className="w-12 h-12 rounded-2xl bg-accent flex items-center justify-center mb-4">
                <svg
                  className="size-6 text-accent"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 3l6.06 8.94L21 8l-5.94 13.9L12 22l-8-5.94L3 8l5.94-13.9L12 3ZM12 8l2 4 4 6-6 2-4-6-4 6 6-2Z" />
                </svg>
              </div>
              <h4 className="text-xl font-semibold mb-2">Aprovação Humana</h4>
              <p className="text-sm text-muted-foreground/70">
                Todas as mudanças passam por revisão humana antes de serem implementadas
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Bottom */}
      <section className="atm-hero py-20 sm:py-32 lg:py-40 bg-primary/5 text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">
              Transforme suas campanhas com IA
            </h2>
            <p className="text-lg sm:text-xl mb-8 max-w-2xl mx-auto text-muted-foreground/80">
              Get a free campaign analysis and discover how IA can improve your ROI
            </p>
            <div className="flex gap-4 justify-center sm:gap-6 lg:gap-8">
              <Button asChild variant="primary" size="lg" className="flex items-center gap-2">
                <Link
                  href="/contato"
                  className="flex items-center gap-2 text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <svg
                    className="size-4"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Solicitar Orçamento
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="flex items-center gap-2"
              >
                <Link
                  href="/sobre"
                  className="flex items-center gap-2 text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <svg
                    className="size-4"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Saiba mais sobre nós
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
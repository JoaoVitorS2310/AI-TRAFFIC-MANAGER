import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusPill } from "@/components/ui/status-pill";

export const metadata = {
  title: "Quem somos - AI Traffic Manager",
  description:
    "Conheça a AI Traffic Manager, uma equipe de especialistas em tráfego pago com anos de experiência em ajudar empresas em Goiânia a crescer através de campanhas otimizadas com inteligência artificial e aprovação humana.",
  keywords: ["AI Traffic Manager", "quem somos", "empresa", "tráfego pago", "Goiânia"],
  openGraph: {
    title: "Quem somos - AI Traffic Manager",
    description:
      "Conheça a AI Traffic Manager, uma equipe de especialistas em tráfego pago com anos de experiência em ajudar empresas em Goiânia a crescer através de campanhas otimizadas com inteligência artificial e aprovação humana.",
    url: "/sobre",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "AI Traffic Manager - Quem Somos",
      },
    ],
    locale: "pt_BR",
    siteName: "AI Traffic Manager",
  },
  twitter: {
    card: "summary_large_image",
    title: "Quem somos - AI Traffic Manager",
    description:
      "Conheça a AI Traffic Manager, uma equipe de especialistas em tráfego pago com anos de experiência em ajudar empresas em Goiânia a crescer através de campanhas otimizadas com inteligência artificial e aprovação humana.",
  },
};

export default function SobrePage() {
  return (
    <main className="min-h-screen bg-background">
      <section className="atm-hero py-20 sm:py-32 lg:py-40 bg-gradient-to-b from-background via-mixed to-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="Quem Somos"
            description="Conheça a equipe por trás da AI Traffic Manager"
          />
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Missão</h3>
              <p className="text-sm text-muted-foreground/70">
                Ajudar empresas de todos os tamanhos a alcançarem crescimento sustentável através de gestão de tráfego pago transparente e otimizada com inteligência artificial.
              </p>
            </div>
            <div>
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Visão</h3>
              <p className="text-sm text-muted-foreground/70">
                Ser referência nacional em gestão de tráfego pago, reconhecida pela excelência em resultados e inovação constante.
              </p>
            </div>
            <div>
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Valores</h3>
              <ul className="text-sm text-muted-foreground/70 space-y-2">
                <li>Transparência em todas as campanhas</li>
                <li>Resultados mensuráveis e honestos</li>
                <li>Inovação com responsabilidade</li>
                <li>Aprovação humana em todas as mudanças</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="py-24 sm:py-32 lg:py-40 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Nossa Equipe</h3>
              <div className="space-y-4">
                <div className="p-6 rounded-2xl bg-card border border-border/50 hover:hover:bg-card/80 transition-colors">
                  <h4 className="font-semibold">Gustavo Silva</h4>
                  <p className="text-xs text-muted-foreground/60">Founder & CEO</p>
                </div>
                <div className="p-6 rounded-2xl bg-card border border-border/50 hover:hover:bg-card/80 transition-colors">
                  <h4 className="font-semibold">Mariana Costa</h4>
                  <p className="text-xs text-muted-foreground/60">Strategist Senior</p>
                </div>
                <div className="p-6 rounded-2xl bg-card border border-border/50 hover:hover:bg-card/80 transition-colors">
                  <h4 className="font-semibold">Rafael Mendes</h4>
                  <p className="text-xs text-muted-foreground/60">Data Analyst</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Nossa Trajetória</h3>
              <ol className="list-decimal list-inside text-sm text-muted-foreground/70 space-y-2">
                <li>2019: Fundação da AI Traffic Manager em Goiânia</li>
                <li>2020: Primeira campanha Meta Ads otimizada com IA</li>
                <li>2021: Expansão para Google Ads e SEO técnico</li>
                <li>2022: Implementação de diagnóstico IA em 24h</li>
                <li>2023: +50 campanhas gerenciadas ativas</li>
                <li>2024: Reconhecimento como referência em tráfego pago</li>
              </ol>
            </div>

            <div>
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Clientes Satisfatórios</h3>
              <p className="text-sm text-muted-foreground/70">
                +120 empresas cresceram com nossas estratégias de tráfego pago
              </p>
              <div className="mt-4">
                <StatusPill label="94%" tone="success" />
                <span className="text-muted-foreground/70"> taxa de retenção</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
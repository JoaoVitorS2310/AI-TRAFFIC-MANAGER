import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusPill } from "@/components/ui/status-pill";

const services = [
  {
    id: "meta-ads",
    title: "Gestão de Meta Ads",
    description:
      "Otimização contínua de suas campanhas Meta Ads com diagnóstico semanal e sugestões de IA para melhorar seu ROI. Trabalhamos com criação de anúncios, segmentação e relatórios transparentes.",
    tone: "success",
    highlight: "ATIVO",
  },
  {
    id: "google-ads",
    title: "Google Ads",
    description:
      "Campanhas de busca e display com segmentação inteligente e ajustes em tempo real. Maximizamos seu orçamento com palavras-chave estratégicas e lances otimizados.",
    tone: "success",
    highlight: "ATIVO",
  },
  {
    id: "seo-tecnico",
    title: "SEO Técnico",
    description:
      "Otimização de estrutura, velocidade e conteúdo para ranqueamento orgânico sustentável. Auditoria completa e melhorias contínuas para melhorar seu ranqueamento no Google.",
    tone: "neutral",
    highlight: "EM ANÁLISE",
  },
  {
    id: "consultoria",
    title: "Consultoria Estratégica",
    description:
      "Planejamento estratégico personalizado para o seu negócio. Análise de mercado, definição de KPIs e roadmap de otimização com acompanhamento mensal.",
    tone: "warning",
    highlight: "NOVO",
  },
];

export const metadata = {
  title: "Serviços - AI Traffic Manager",
  description:
    "Confira todos os serviços de gestão de tráfego pago oferecidos pela AI Traffic Manager: Meta Ads, Google Ads, SEO técnico e consultoria estratégica com diagnóstico em 24 horas e aprovação humana.",
  keywords: ["AI Traffic Manager", "serviços", "Meta Ads", "Google Ads", "SEO", "tráfego pago"],
  openGraph: {
    title: "Serviços - AI Traffic Manager",
    description:
      "Confira todos os serviços de gestão de tráfego pago oferecidos pela AI Traffic Manager: Meta Ads, Google Ads, SEO técnico e consultoria estratégica com diagnóstico em 24 horas e aprovação humana.",
    url: "/servicos",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "AI Traffic Manager - Serviços",
      },
    ],
    locale: "pt_BR",
    siteName: "AI Traffic Manager",
  },
  twitter: {
    card: "summary_large_image",
    title: "Serviços - AI Traffic Manager",
    description:
      "Confira todos os serviços de gestão de tráfego pago oferecidos pela AI Traffic Manager: Meta Ads, Google Ads, SEO técnico e consultoria estratégica com diagnóstico em 24 horas e aprovação humana.",
  },
};

export default function ServicosPage() {
  return (
    <main className="min-h-screen bg-background">
      <section className="atm-hero py-20 sm:py-32 lg:py-40 bg-gradient-to-b from-background via-mixed to-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="Nossos Serviços"
            description="Gestão de tráfego pago completa com inteligência artificial e aprovação humana"
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <Card key={service.id} className="h-full">
                <CardHeader>
                  <CardTitle>{service.title}</CardTitle>
                  <CardDescription>{service.description}</CardDescription>
                </CardHeader>
                <StatusPill label={service.highlight} tone={service.tone} />
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 sm:py-32 lg:py-40 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">
                Por que escolher nossos serviços
              </h3>
              <ul className="list-disc list-inside text-sm text-muted-foreground/70 space-y-2">
                <li>
                  Diagnóstico IA em 24 horas para todas as campanhas
                </li>
                <li>
                  Todas as mudanças passam por aprovação humana antes da implementação
                </li>
                <li>
                  Relatórios mensais transparentes com métricas completas
                </li>
                <li>
                  Otimização contínua baseada em dados de performance
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">
                Investimento
              </h3>
              <p className="text-sm text-muted-foreground/70">
                A partir de R$ 1.500/mês com plano mínimo de 3 meses
              </p>
              <StatusPill label="94%" tone="success" />
              <span className="text-muted-foreground/70">
                de nossos clientes mantêm plano ativo após 6 meses
              </span>
            </div>

            <div>
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">
                Próximos Passos
              </h3>
              <ol className="list-decimal list-inside text-sm text-muted-foreground/70 space-y-2">
                <li>
                  Solicite uma análise gratuita do suas campanhas
                </li>
                <li>
                  Receba um diagnóstico detalhado em até 24h
                </li>
                <li>
                  Implemente as recomendações com nossa equipe
                </li>
                <li>
                  Acompanhe os resultados em tempo real
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
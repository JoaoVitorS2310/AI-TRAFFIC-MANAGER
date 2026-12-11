import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusPill } from "@/components/ui/status-pill";

export const metadata = {
  title: "Contato - AI Traffic Manager",
  description:
    "Entre em contato com a AI Traffic Manager para solicitar uma análise gratuita das suas campanhas de tráfego pago. Nos localizamos em Goiânia e atendemos clientes em todo o Brasil.",
  keywords: ["AI Traffic Manager", "contato", "falar com especialista", "orçamento tráfego pago"],
  openGraph: {
    title: "Contato - AI Traffic Manager",
    description:
      "Entre em contato com a AI Traffic Manager para solicitar uma análise gratuita das suas campanhas de tráfego pago. Nos localizamos em Goiânia e atendemos clientes em todo o Brasil.",
    url: "/contato",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "AI Traffic Manager - Contato",
      },
    ],
    locale: "pt_BR",
    siteName: "AI Traffic Manager",
  },
  twitter: {
    card: "summary_large_image",
    title: "Contato - AI Traffic Manager",
    description:
      "Entre em contato com a AI Traffic Manager para solicitar uma análise gratuita das suas campanhas de tráfego pago. Nos localizamos em Goiânia e atendemos clientes em todo o Brasil.",
  },
};

export default function ContatoPage() {
  return (
    <main className="min-h-screen bg-background">
      <section className="atm-hero py-20 sm:py-32 lg:py-40 bg-gradient-to-b from-background via-mixed to-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="Fale Conosco"
            description="Temos prazer em ajudar seu negócio a crescer através de tráfego pago otimizado"
          />
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {/* Contact Form */}
            <div>
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">
                Formulário de Contato
              </h3>
              <form className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Nome completo
                  </label>
                  <input
                    type="text"
                    name="name"
                    className="w-full rounded-xl border border-border px-4 py-3 focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors"
                    placeholder="Seu nome"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    className="w-full rounded-xl border border-border px-4 py-3 focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors"
                    placeholder="exemplo@empresa.com"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Empresa
                  </label>
                  <input
                    type="text"
                    name="company"
                    className="w-full rounded-xl border border-border px-4 py-3 focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors"
                    placeholder="Nome da empresa"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Mensagem
                  </label>
                  <textarea
                    name="message"
                    rows={4}
                    className="w-full rounded-xl border border-border px-4 py-3 focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors resize-none"
                    placeholder="Conte sobre suas campanhas e objetivos"
                    required
                  ></textarea>
                </div>
                <div>
                  <Button asChild variant="primary" size="lg" className="flex items-center gap-2">
                    <Link
                      href="/"
                      className="flex items-center gap-2 text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <svg
                        className="size-4"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                      Enviar Mensagem
                    </Link>
                  </Button>
                </div>
              </form>
            </div>

            {/* Contact Info */}
            <div>
              <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-4">
                Informações de Contato
              </h3>
              <div className="space-y-6">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded bg-primary-soft flex items-center justify-center flex-shrink-0">
                    <svg
                      className="size-5 text-primary"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .67 2.83 2 2 0 0 1-.45.13 12.84 12.84 0 0 0 2.83.67 2 2 0 0 1 1.72.45 12.84 12.84 0 0 0 2.83.67 2 2 0 0 1 .13-2.83 12.84 12.84 0 0 0-.67-2.83 2 2 0 0 1-1.72-.45A19.76 19.76 0 0 1 2 16.92v3" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium">Endereço</p>
                    <p className="text-sm text-muted-foreground/70">
                      Av. das Flores, 1000 - Sala 101
                    </p>
                    <p className="text-sm text-muted-foreground/70">Goiânia - GO</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded bg-primary-soft flex items-center justify-center flex-shrink-0">
                    <svg
                      className="size-5 text-primary"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .67 2.83 2 2 0 0 1-.45.13 12.84 12.84 0 0 0 2.83.67 2 2 0 0 1 1.72.45 12.84 12.84 0 0 0 2.83.67 2 2 0 0 1 .13-2.83 12.84 12.84 0 0 0-.67-2.83 2 2 0 0 1-1.72-.45A19.76 19.76 0 0 1 2 16.92v3" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium">Telefone</p>
                    <p className="text-sm text-muted-foreground/70">
                      +55 62 98456-7890
                    </p>
                    <p className="text-sm text-muted-foreground/70">Horário: Seg-Sex 8h-18h</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded bg-primary-soft flex items-center justify-center flex-shrink-0">
                    <svg
                      className="size-5 text-primary"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .67 2.83 2 2 0 0 1-.45.13 12.84 12.84 0 0 0 2.83.67 2 2 0 0 1 1.72.45 12.84 12.84 0 0 0 2.83.67 2 2 0 0 1 .13-2.83 12.84 12.84 0 0 0-.67-2.83 2 2 0 0 1-1.72-.45A19.76 19.76 0 0 1 2 16.92v3" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium">Email</p>
                    <p className="text-sm text-muted-foreground/70">
                      contato@aitrafficmanager.com.br
                    </p>
                    <p className="text-sm text-muted-foreground/70">
                      Suporte: suporte@aitrafficmanager.com.br
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
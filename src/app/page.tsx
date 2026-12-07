import Link from "next/link";
import { ArrowRight, BarChart3, Bot, ShieldCheck } from "lucide-react";

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(60%_100%_at_50%_0%,var(--color-accent),transparent)]" />
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold tracking-tight">
            <BarChart3 className="size-5 text-primary" />
            AI Traffic Manager
          </div>
          <Link
            href="/login"
            className="rounded-md border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
          >
            Entrar
          </Link>
        </header>

        <section className="atm-animate-in flex flex-1 flex-col justify-center py-24">
          <span className="mb-6 w-fit rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            Em desenvolvimento · Etapa 2 de 10
          </span>
          <h1 className="max-w-3xl text-5xl font-semibold tracking-tight text-foreground sm:text-6xl">
            Seu gestor de tráfego pago com inteligência artificial.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Conecte sua conta do Meta Ads, acompanhe investimento, leads e custo por lead em um
            painel único e receba diagnósticos explicáveis da IA — com toda alteração sujeita à
            sua aprovação.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Acessar plataforma <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-3 text-sm font-semibold transition-colors hover:bg-accent"
            >
              Ver estrutura do painel
            </Link>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Status atual: autenticação e integrações ainda serão implementadas. Nenhum dado de
            campanha é exibido nesta versão.
          </p>
        </section>

        <footer className="grid gap-4 border-t border-border pt-8 text-sm text-muted-foreground sm:grid-cols-3">
          <div className="flex items-start gap-2">
            <Bot className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>IA com decisões explicáveis e baseada em métricas reais da conta.</span>
          </div>
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>Dados separados por organização e alterações apenas com aprovação.</span>
          </div>
          <div className="flex items-start gap-2">
            <BarChart3 className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>Relatórios semanais e mensais com exportação em PDF.</span>
          </div>
        </footer>
      </div>
    </main>
  );
}

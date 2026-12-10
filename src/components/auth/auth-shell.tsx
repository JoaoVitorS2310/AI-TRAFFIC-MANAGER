import Link from "next/link";
import { ArrowLeft, BarChart3, LockKeyhole, ShieldCheck, Users } from "lucide-react";
import { PageTransition } from "@/components/ui/page-transition";

/** Layout split-screen para autenticação; no mobile o painel vira topo compacto. */
export function AuthShell({
  title,
  description,
  children,
  backHref = "/",
  backLabel = "Voltar ao site",
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <PageTransition>
      <main className="atm-fade-in relative flex min-h-screen bg-background">
        <div aria-hidden className="auth-light" />
        <section className="atm-deep-panel relative hidden w-1/2 flex-col justify-between overflow-hidden p-12 lg:flex">
          <div aria-hidden className="atm-grid-bg absolute inset-0 !opacity-25" />
          <div aria-hidden className="auth-orbit atm-glow -left-16 -top-24 h-96 w-96 opacity-50" />
          <div aria-hidden className="auth-orbit absolute -bottom-32 -right-24 size-96 rounded-full border-[3rem] border-white/10" />
          <div className="auth-brand-in relative">
            <Link href="/" className="inline-flex items-center gap-2 text-lg font-semibold tracking-tight" aria-label="AI Traffic Manager — início">
              <span className="atm-brand-gradient flex size-9 items-center justify-center rounded-lg text-primary-foreground shadow-[0_4px_12px_-6px_var(--brand-glow)]">
                <BarChart3 className="size-5" aria-hidden />
              </span>
              AI Traffic Manager
            </Link>
            <div className="mt-20 max-w-md">
              <h2 className="atm-display text-4xl text-deep-ink">
                Decisões melhores começam com dados explicados.
              </h2>
              <p className="mt-5 text-deep-muted">
                Acompanhe seus resultados, entenda o que a IA encontrou e aprove cada mudança antes
                que ela aconteça.
              </p>
            </div>
          </div>
          <div className="auth-brand-in relative flex flex-wrap gap-x-8 gap-y-3 text-sm text-deep-muted">
            <span className="flex items-center gap-2"><ShieldCheck aria-hidden className="size-4" /> Aprovação humana</span>
            <span className="flex items-center gap-2"><LockKeyhole aria-hidden className="size-4" /> Tokens cifrados</span>
            <span className="flex items-center gap-2"><Users aria-hidden className="size-4" /> Dados por organização</span>
          </div>
        </section>

        <section className="flex min-h-screen w-full flex-col px-5 py-6 sm:px-8 lg:w-1/2 lg:px-16 lg:py-10">
          <div className="flex items-center justify-between lg:justify-end">
            <Link href="/" className="flex items-center gap-2 font-semibold lg:hidden" aria-label="AI Traffic Manager — início">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <BarChart3 aria-hidden className="size-4" />
              </span>
              AI Traffic Manager
            </Link>
            <Link
              href={backHref}
              transitionTypes={["nav-back"]}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors "
            >
              <ArrowLeft aria-hidden className="size-4" /> {backLabel}
            </Link>
          </div>

          <div className="auth-form-in mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
            <h1 className="auth-line-in text-3xl font-semibold tracking-tight">{title}</h1>
            <p className="auth-line-in mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
            <div className="auth-card-in mt-8 rounded-2xl border border-border/70 bg-card/85 p-6 shadow-[var(--atm-shadow-md)] backdrop-blur">{children}</div>
          </div>
        </section>
      </main>
    </PageTransition>
  );
}

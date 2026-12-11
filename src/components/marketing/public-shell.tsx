import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Casca comum das páginas institucionais. Usa apenas tokens semânticos do app,
 * então acompanha os temas claro/escuro sem duplicar cores.
 */
export function PublicShell({
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <main id="conteudo-principal" className="min-h-screen bg-background">
      <div aria-hidden className="atm-ambient" />
      <section className={cn("relative px-4 pb-20 pt-20 sm:px-6 sm:pb-24 sm:pt-28 lg:px-8", className)}>
        <div className="mx-auto w-full max-w-6xl">
          <header className="max-w-3xl">
            <p className="atm-kicker">{eyebrow}</p>
            <h1 className="atm-display atm-brand-text mt-4 text-4xl sm:text-5xl lg:text-6xl">
              {title}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
              {description}
            </p>
          </header>
          <div className="mt-12">{children}</div>
        </div>
      </section>
    </main>
  );
}

export function FeatureCard({
  icon: Icon,
  title,
  description,
  tone = "primary",
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  tone?: "primary" | "success" | "warning" | "neutral";
  className?: string;
}) {
  const iconTone = {
    primary: "bg-primary-soft text-primary",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    neutral: "bg-muted text-muted-foreground",
  }[tone];

  return (
    <article
      className={cn(
        "atm-surface-raised atm-lift flex h-full flex-col rounded-2xl border border-border/80 p-6 shadow-[var(--atm-shadow-sm)]",
        className,
      )}
    >
      <span className={cn("flex size-11 items-center justify-center rounded-xl", iconTone)}>
        <Icon aria-hidden className="size-5" />
      </span>
      <h2 className="mt-5 text-lg font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
    </article>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <header className="mb-8 max-w-2xl">
      <p className="atm-kicker">{eyebrow}</p>
      <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
      {description && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>}
    </header>
  );
}

export function InlineLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
      <ArrowRight aria-hidden className="size-3.5" />
    </Link>
  );
}

/** Aviso honesto: dados de demonstração e integrações dependem de credenciais. */
export function TransparencyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-10 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-soft p-4 text-sm leading-relaxed text-foreground">
      <span aria-hidden className="mt-1 size-2 shrink-0 rounded-full bg-warning" />
      <span>{children}</span>
    </p>
  );
}

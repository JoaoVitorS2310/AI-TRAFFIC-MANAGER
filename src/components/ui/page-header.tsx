import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; href?: string };

/** Cabeçalho padrão de todas as páginas do painel. */
export function PageHeader({
  title,
  description,
  breadcrumb,
  actions,
  badge,
  className,
}: {
  title: string;
  description?: string;
  breadcrumb?: Crumb[];
  actions?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("atm-state-in flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {breadcrumb && breadcrumb.length > 0 && (
          <nav aria-label="Navegação estrutural" className="mb-3 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            {breadcrumb.map((crumb, index) => (
              <span key={`${crumb.label}-${index}`} className="flex items-center gap-1">
                {index > 0 && <ChevronRight aria-hidden className="size-3" />}
                {crumb.href ? (
                  <Link href={crumb.href} transitionTypes={["nav-back"]} className="transition-colors hover:text-foreground">
                    {crumb.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="font-medium text-foreground">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <span aria-hidden className="atm-rail h-8 w-1 shrink-0 rounded-full bg-primary" />
          <span className="atm-mask">
            <h1 className="atm-mask-word atm-display text-[1.85rem] sm:text-4xl">{title}</h1>
          </span>
          {badge}
        </div>
        {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:pl-4">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

import Link from "next/link";
import { ArrowLeft, BarChart3, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
      <main className="atm-fade-in flex min-h-screen bg-background">
        <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex">
          <div aria-hidden className="absolute inset-0 opacity-20 [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(70%_70%_at_30%_20%,black,transparent)]" />
          <div aria-hidden className="absolute -bottom-32 -right-24 size-96 rounded-full border-[3rem] border-primary-foreground/10" />
          <div className="relative">
            <Link href="/" className="inline-flex items-center gap-2 text-lg font-semibold tracking-tight" aria-label="AI Traffic Manager — início">
              <span className="flex size-9 items-center justify-center rounded-sm bg-primary-foreground/15">
                <BarChart3 className="size-5" aria-hidden />
              </span>
              AI Traffic Manager
            </Link>
            <div className="mt-20 max-w-md">
              <Badge className="border-primary-foreground/20 bg-primary-foreground/10 text-primary-foreground">
                <Sparkles aria-hidden className="size-3" /> Gestão inteligente de tráfego
              </Badge>
              <h2 className="mt-6 text-4xl font-semibold leading-tight tracking-tight">
                Decisões melhores começam com dados explicados.
              </h2>
              <p className="mt-5 text-primary-foreground/80">
                Acompanhe seus resultados, entenda o que a IA encontrou e aprove cada mudança antes
                que ela aconteça.
              </p>
            </div>
          </div>
          <div className="relative flex flex-wrap gap-x-8 gap-y-3 text-sm text-primary-foreground/80">
            <span className="flex items-center gap-2"><ShieldCheck aria-hidden className="size-4" /> Aprovação humana</span>
            <span className="flex items-center gap-2"><LockKeyhole aria-hidden className="size-4" /> Tokens cifrados</span>
          </div>
        </section>

        <section className="flex min-h-screen w-full flex-col px-5 py-6 sm:px-8 lg:w-1/2 lg:px-16 lg:py-10">
          <div className="flex items-center justify-between lg:justify-end">
            <Link href="/" className="flex items-center gap-2 font-semibold lg:hidden" aria-label="AI Traffic Manager — início">
              <span className="flex size-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
                <BarChart3 aria-hidden className="size-4" />
              </span>
              AI Traffic Manager
            </Link>
            <Link
              href={backHref}
              transitionTypes={["nav-back"]}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft aria-hidden className="size-4" /> {backLabel}
            </Link>
          </div>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
            <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
            <div className="mt-8">{children}</div>
          </div>
        </section>
      </main>
    </PageTransition>
  );
}

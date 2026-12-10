import Link from "next/link";
import { ArrowRight, Heart, Sparkles } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { getPlan } from "@/lib/plans/catalog";

export const metadata = { title: "Regularizar assinatura" };

export default async function RegularizarPage() {
  const tenant = await requireTenant();
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId: tenant.organizationId },
    select: { planCode: true, status: true },
  });
  const plan = getPlan(subscription?.planCode ?? "BASIC") ?? getPlan("BASIC")!;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10">
      <div aria-hidden className="atm-grid-bg absolute inset-0 !opacity-20" />
      <div aria-hidden className="atm-glow -left-24 top-1/4 h-96 w-96 opacity-40" />

      <div className="atm-card-surface relative z-10 w-full max-w-lg rounded-3xl border border-border bg-card/90 p-8 text-center shadow-2xl backdrop-blur sm:p-10">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Heart aria-hidden className="size-6" />
        </span>
        <h1 className="auth-line-in mt-6 text-3xl font-semibold tracking-tight">A gente sente sua falta</h1>
        <p className="auth-line-in mt-3 text-sm leading-relaxed text-muted-foreground">
          Parece que o pagamento do seu plano {plan.name} não está em dia. Sem a assinatura ativa, os recursos
          avançados da plataforma ficam indisponíveis — mas seu espaço continua aqui, esperando por você.
        </p>
        <p className="auth-line-in mt-2 text-sm leading-relaxed text-muted-foreground">
          Volte quando quiser. É só regularizar que tudo volta a funcionar como antes.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <Link
            href={`/pagamento?plano=${plan.code}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-px"
          >
            <Sparkles aria-hidden className="size-4" /> Regularizar pagamento <ArrowRight aria-hidden className="size-4" />
          </Link>
          <Link href="/" className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
            Voltar ao site
          </Link>
        </div>
      </div>
    </main>
  );
}

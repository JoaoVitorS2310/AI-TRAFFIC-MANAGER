import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { getServerEnv } from "@/lib/env";
import { getPlan, isPlanCode } from "@/lib/plans/catalog";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { CheckoutPanel } from "@/components/auth/checkout-panel";
import { AppShell } from "@/components/layout/app-shell";

export const metadata = { title: "Pagamento" };

export default async function PaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ plano?: string; checkout?: string; ciclo?: string }>;
}) {
  const [tenant, query] = await Promise.all([requireTenant(), searchParams]);
  if (!query.plano || !isPlanCode(query.plano)) redirect("/saldo");

  const plan = getPlan(query.plano)!;
  const env = getServerEnv();
  const configured = env.PAYMENT_PROVIDER === "pagarme"
    ? Boolean(env.PAGARME_SECRET_KEY && env.PAGARME_PUBLIC_KEY)
    : env.PAYMENT_PROVIDER === "mercadopago"
      ? Boolean(env.MP_ACCESS_TOKEN && env.MP_PUBLIC_KEY)
      : env.PAYMENT_PROVIDER === "asaas"
        ? Boolean(env.ASAAS_API_KEY)
        : Boolean(env.STRIPE_SECRET_KEY);
  const paid = query.checkout === "success";

  return (
    <AppShell tenant={tenant} blockExpired={false} renewal={false}>
      <PageTransition>
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
          <PageHeader
            title="Finalizar assinatura"
            description="Confirme o plano e conclua o pagamento para liberar o acesso completo."
            breadcrumb={[{ label: "Conta" }, { label: "Pagamento" }]}
          />
          {paid && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-success/30 bg-success-soft p-4 text-sm text-success" role="status">
              <span className="flex items-center gap-2">
                <CheckCircle2 aria-hidden className="size-4" /> Pagamento aprovado. O acesso será liberado após a confirmação.
              </span>
              <Link href="/dashboard" className="font-medium underline underline-offset-4">Ir para o painel</Link>
            </div>
          )}
          <CheckoutPanel
            planCode={plan.code}
            planName={plan.name}
            priceLabel={plan.priceLabel}
            priceCents={plan.priceCents}
            annualPriceCents={plan.yearlyPriceCents}
            annualDiscountPercent={plan.annualDiscountPercent}
            configured={configured}
            merchant={tenant.organizationName}
            publishableKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""}
            provider={env.PAYMENT_PROVIDER}
            pagarmePublicKey={env.PAGARME_PUBLIC_KEY}
            mpPublicKey={env.MP_PUBLIC_KEY}
            initialCycle={query.ciclo === "anual" ? "annual" : "monthly"}
          />
        </div>
      </PageTransition>
    </AppShell>
  );
}

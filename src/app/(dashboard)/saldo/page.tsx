import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, Coins, CreditCard } from "lucide-react";

import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/status-pill";
import { Button } from "@/components/ui/button";
import { formatCents, formatDate } from "@/lib/format";
import { getPlan } from "@/lib/plans/catalog";
import { getServerEnv, type ServerEnv } from "@/lib/env";
import { requireTenant } from "@/server/auth/tenant";
import { hasPermission } from "@/server/auth/permissions";
import { prisma } from "@/server/db/prisma";
import { getCreditsOverview } from "@/server/credits/service";

export const metadata = {
  title: "Plano e saldo",
  description: "O plano atual, a data de renovação e o saldo de créditos desta conta.",
};

type PillTone = "neutral" | "success" | "warning" | "destructive" | "primary";

type SubscriptionRow = {
  planCode: string;
  status: string;
  trialEndsAt: Date | null;
  currentPeriodEnd: Date | null;
  commitmentEnd: Date | null;
  billingCycle: string;
  autoRenew: boolean;
  externalCustomerId: string | null;
  externalSubscriptionId: string | null;
};

const STATUS_STYLE: Record<string, { label: string; tone: PillTone }> = {
  TRIALING: { label: "Em período de teste", tone: "primary" },
  ACTIVE: { label: "Ativo", tone: "success" },
  PAST_DUE: { label: "Pagamento em atraso", tone: "warning" },
  CANCELED: { label: "Cancelado", tone: "destructive" },
};

/** Frase de estado com a data real registrada. Sem prazo ou condição inventados. */
function statusSentence(subscription: SubscriptionRow) {
  if (subscription.status === "TRIALING") {
    return subscription.trialEndsAt
      ? `Seu período de teste termina em ${formatDate(subscription.trialEndsAt)}.`
      : "Nenhuma data de término do teste está registrada.";
  }
  if (subscription.status === "PAST_DUE") {
    return subscription.currentPeriodEnd
      ? `O último período pago terminou em ${formatDate(subscription.currentPeriodEnd)}.`
      : "Nenhum período pago está registrado.";
  }
  if (subscription.status === "CANCELED") {
    return subscription.currentPeriodEnd
      ? `O acesso pago vai até ${formatDate(subscription.currentPeriodEnd)}.`
      : "Nenhum período pago está registrado.";
  }
  if (!subscription.currentPeriodEnd) return "Nenhuma data de renovação está registrada.";
  return subscription.autoRenew
    ? `A próxima renovação está prevista para ${formatDate(subscription.currentPeriodEnd)}.`
    : `O período atual vai até ${formatDate(subscription.currentPeriodEnd)}.`;
}

/** Nome do provedor e se ele está configurado neste ambiente (mesma regra da página de pagamento). */
function paymentProvider(env: ServerEnv) {
  switch (env.PAYMENT_PROVIDER) {
    case "pagarme":
      return { label: "Pagar.me", configured: Boolean(env.PAGARME_SECRET_KEY && env.PAGARME_PUBLIC_KEY) };
    case "mercadopago":
      return { label: "Mercado Pago", configured: Boolean(env.MP_ACCESS_TOKEN && env.MP_PUBLIC_KEY) };
    case "asaas":
      return { label: "Asaas", configured: Boolean(env.ASAAS_API_KEY) };
    default:
      return { label: "Stripe", configured: Boolean(env.STRIPE_SECRET_KEY) };
  }
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-base font-medium leading-relaxed text-balance">{children}</dd>
    </div>
  );
}

export default async function PlanoESaldoPage() {
  const tenant = await requireTenant();

  const [subscription, credits] = await Promise.all([
    prisma.subscription.findUnique({
      where: { organizationId: tenant.organizationId },
      select: {
        planCode: true,
        status: true,
        trialEndsAt: true,
        currentPeriodEnd: true,
        commitmentEnd: true,
        billingCycle: true,
        autoRenew: true,
        externalCustomerId: true,
        externalSubscriptionId: true,
      },
    }),
    getCreditsOverview(tenant.organizationId),
  ]);

  const plan = subscription ? getPlan(subscription.planCode) : undefined;
  const statusStyle = subscription ? STATUS_STYLE[subscription.status] : undefined;
  const canManageBilling = hasPermission(tenant.role, "BILLING_MANAGE");
  const provider = paymentProvider(getServerEnv());
  const checkoutHref = `/pagamento?plano=${subscription?.planCode ?? "BASIC"}`;
  const balanceCents = credits.balance.balanceCents;
  const billingLinkedToProvider = Boolean(
    subscription?.externalCustomerId || subscription?.externalSubscriptionId,
  );

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Plano e saldo"
        description="O que está contratado hoje, quando renova e quanto você tem de crédito nesta conta."
        breadcrumb={[{ label: "Painel", href: "/dashboard" }, { label: "Conta" }, { label: "Plano e saldo" }]}
      />

      <Reveal>
        <section aria-labelledby="plano-title" className="flex flex-col gap-4">
          <h2 id="plano-title" className="text-lg font-semibold tracking-[-0.01em]">
            Seu plano
          </h2>
          <Card>
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <CardTitle className="text-lg">{plan ? plan.name : "Nenhum plano ativo"}</CardTitle>
                <CardDescription className="mt-1 text-base">
                  {subscription
                    ? statusSentence(subscription)
                    : "Esta conta não tem assinatura registrada. Escolha um plano para liberar os recursos do painel."}
                </CardDescription>
                {subscription?.billingCycle === "ANNUAL" && subscription.commitmentEnd && (
                  <p className="mt-1 text-base text-muted-foreground">
                    Compromisso de 12 meses até {formatDate(subscription.commitmentEnd)}.
                  </p>
                )}
              </div>
              <StatusPill
                label={statusStyle?.label ?? (subscription ? subscription.status : "Sem assinatura")}
                tone={statusStyle?.tone ?? "neutral"}
              />
            </CardHeader>

            <CardContent className="flex flex-col gap-5">
              {subscription ? (
                <dl className="grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
                  <InfoRow label="Situação">{statusStyle?.label ?? subscription.status}</InfoRow>
                  <InfoRow label="Renovação ou teste">
                    {subscription.status === "TRIALING"
                      ? subscription.trialEndsAt
                        ? formatDate(subscription.trialEndsAt)
                        : "Sem data registrada"
                      : subscription.currentPeriodEnd
                        ? formatDate(subscription.currentPeriodEnd)
                        : "Sem data registrada"}
                  </InfoRow>
                  <InfoRow label="Cobrança">
                    {subscription.billingCycle === "ANNUAL" ? "Anual" : "Mensal"}
                  </InfoRow>
                  <InfoRow label="Renovação automática">
                    {subscription.autoRenew ? "Ligada" : "Desligada"}
                  </InfoRow>
                </dl>
              ) : (
                <p className="max-w-prose text-base leading-relaxed text-muted-foreground">
                  Nenhum plano ativo. Quando uma assinatura for registrada, ela aparece aqui com a data de
                  renovação e o ciclo de cobrança.
                </p>
              )}

              <div className="flex flex-wrap gap-2 border-t border-border pt-5">
                <Button asChild variant="outline">
                  <Link href="/settings">Ver planos disponíveis</Link>
                </Button>
                {canManageBilling && (
                  <Button asChild>
                    <Link href={checkoutHref}>
                      {subscription ? "Ir para o pagamento" : "Escolher um plano"}
                      <ArrowRight aria-hidden className="size-4" />
                    </Link>
                  </Button>
                )}
              </div>
              {!canManageBilling && (
                <p className="max-w-prose text-base leading-relaxed text-muted-foreground">
                  Quem altera o plano e o pagamento é o responsável pela conta. Você pode pedir a mudança a
                  essa pessoa.
                </p>
              )}
            </CardContent>
          </Card>
        </section>
      </Reveal>

      <Reveal delay={0.06}>
        <section aria-labelledby="saldo-title" className="flex flex-col gap-4">
          <h2 id="saldo-title" className="text-lg font-semibold tracking-[-0.01em]">
            Saldo de créditos
          </h2>
          <Card>
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <CardTitle className="text-lg">Disponível hoje</CardTitle>
                <CardDescription className="mt-1 text-base">
                  Valor registrado no sistema, em reais. Nenhum valor é estimado nesta tela.
                </CardDescription>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Coins aria-hidden className="size-5" />
              </span>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="text-3xl font-semibold leading-none tracking-[-0.02em] tabular-nums sm:text-4xl">
                {formatCents(balanceCents)}
              </p>
              <p className="max-w-prose text-base leading-relaxed text-muted-foreground">
                {balanceCents > 0
                  ? "O saldo entra apenas quando um pagamento é confirmado pelo provedor. O histórico mostra cada movimentação."
                  : "Nenhum crédito registrado até agora. É possível pedir uma recarga informando o valor que você quiser."}
              </p>
              <div>
                <Button asChild variant="outline">
                  <Link href="/campanha/creditos">
                    Ver histórico de créditos <ArrowRight aria-hidden className="size-4" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      </Reveal>

      <Reveal delay={0.12}>
        <section aria-labelledby="pagamento-title" className="flex flex-col gap-4">
          <h2 id="pagamento-title" className="text-lg font-semibold tracking-[-0.01em]">
            Formas de pagamento
          </h2>
          <Card>
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <CardTitle className="text-lg">
                  {billingLinkedToProvider ? provider.label : "Nenhuma forma de pagamento registrada"}
                </CardTitle>
                <CardDescription className="mt-1 text-base">
                  {billingLinkedToProvider
                    ? "Os dados do cartão ficam no provedor de pagamento. Não guardamos nem exibimos o número do cartão aqui."
                    : "Esta conta ainda não tem cobrança vinculada. Ao assinar um plano, o provedor de pagamento passa a guardar os dados do cartão."}
                </CardDescription>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <CreditCard aria-hidden className="size-5" />
              </span>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              {billingLinkedToProvider ? (
                <dl className="grid gap-5 border-t border-border pt-5 sm:grid-cols-3">
                  <InfoRow label="Provedor">
                    {provider.label}
                    {provider.configured ? "" : " (sem credenciais neste ambiente)"}
                  </InfoRow>
                  <InfoRow label="Assinatura no provedor">
                    {subscription?.externalSubscriptionId
                      ? "Vinculada"
                      : "Cliente cadastrado, sem assinatura vinculada"}
                  </InfoRow>
                  <InfoRow label="Renovação automática">
                    {subscription?.autoRenew ? "Ligada" : "Desligada"}
                  </InfoRow>
                </dl>
              ) : (
                <p className="flex items-start gap-2 border-t border-border pt-5 text-base leading-relaxed text-muted-foreground">
                  <CalendarClock aria-hidden className="mt-0.5 size-4 shrink-0" />
                  Nada foi simulado: esta seção só mostra dados reais. Quando houver um pagamento registrado,
                  ele aparece aqui.
                </p>
              )}

              {canManageBilling ? (
                <div>
                  <Button asChild>
                    <Link href={checkoutHref}>
                      {billingLinkedToProvider ? "Atualizar pagamento" : "Cadastrar pagamento"}
                      <ArrowRight aria-hidden className="size-4" />
                    </Link>
                  </Button>
                </div>
              ) : (
                <p className="max-w-prose text-base leading-relaxed text-muted-foreground">
                  Fale com o responsável pela conta para cadastrar ou trocar a forma de pagamento.
                </p>
              )}
            </CardContent>
          </Card>
        </section>
      </Reveal>
    </div>
  );
}

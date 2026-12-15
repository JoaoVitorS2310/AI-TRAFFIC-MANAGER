import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Coins } from "lucide-react";

import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/status-pill";
import { Button } from "@/components/ui/button";
import { PlanPicker } from "@/components/billing/plan-picker";
import { formatCents, formatDate } from "@/lib/format";
import { getPlan } from "@/lib/plans/catalog";
import { requireTenant } from "@/server/auth/tenant";
import { hasPermission } from "@/server/auth/permissions";
import { prisma } from "@/server/db/prisma";
import { getCreditsOverview } from "@/server/credits/service";

export const metadata = {
  title: "Plano e saldo",
  description: "O plano atual, a data de renovação e o saldo de créditos de anúncio desta conta.",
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
      },
    }),
    getCreditsOverview(tenant.organizationId),
  ]);

  const plan = subscription ? getPlan(subscription.planCode) : undefined;
  const statusStyle = subscription ? STATUS_STYLE[subscription.status] : undefined;
  const canManageBilling = hasPermission(tenant.role, "BILLING_MANAGE");
  const balanceCents = credits.balance.balanceCents;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Plano e saldo"
        description="O que está contratado hoje, quando renova e quanto há de crédito de anúncio nesta conta."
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

              <div className="border-t border-border pt-5">
                <PlanPicker
                  currentPlan={subscription?.planCode ?? ""}
                  canManage={canManageBilling}
                />
              </div>
            </CardContent>
          </Card>
        </section>
      </Reveal>

      <Reveal delay={0.06}>
        <section aria-labelledby="saldo-title" className="flex flex-col gap-4">
          <h2 id="saldo-title" className="text-lg font-semibold tracking-[-0.01em]">
            Créditos de anúncio
          </h2>
          <Card>
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <CardTitle className="text-lg">Disponível hoje</CardTitle>
                <CardDescription className="mt-1 text-base">
                  São os créditos do Facebook: o valor usado para rodar seus anúncios no Facebook e no
                  Instagram.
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
                  ? "Esse é o valor que roda seus anúncios no Facebook e Instagram. Ele entra na conta quando um pagamento é confirmado pelo provedor, e o histórico mostra cada movimentação."
                  : "Ainda não há crédito de anúncio nesta conta. É possível pedir uma recarga com o valor que você quiser; o saldo entra quando o pagamento é confirmado pelo provedor."}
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
    </div>
  );
}

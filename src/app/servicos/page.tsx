import type { Metadata } from "next";
import {
  BarChart3,
  Bot,
  FileText,
  MessagesSquare,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { PLANS } from "@/lib/plans/catalog";
import {
  FeatureCard,
  InlineLink,
  PublicShell,
  SectionHeading,
  TransparencyNote,
} from "@/components/marketing/public-shell";

export const metadata: Metadata = {
  title: "Capacidades e planos — AI Traffic Manager",
  description:
    "Meta Ads com insights de IA, otimizações com aprovação humana, relatórios e planos por capacidade. Preços em BRL definidos no servidor.",
  alternates: { canonical: "/servicos" },
  openGraph: {
    title: "Capacidades e planos — AI Traffic Manager",
    description: "Gestão de Meta Ads com IA que explica, propõe e espera a sua aprovação.",
    url: "/servicos",
    locale: "pt_BR",
    siteName: "AI Traffic Manager",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "AI Traffic Manager" }],
  },
};

export default function ServicosPage() {
  return (
    <PublicShell
      eyebrow="Capacidades"
      title="O que a plataforma faz"
      description="Uma ferramenta para gestores de tráfego pago: conectar a conta, entender as métricas, receber diagnósticos com evidência e decidir com segurança."
    >
      <section aria-label="Capacidades" className="grid gap-4 md:grid-cols-3">
        <FeatureCard
          icon={BarChart3}
          title="Meta Ads"
          description="Sincronização de contas, campanhas, conjuntos, anúncios e métricas diárias e geográficas via OAuth oficial."
        />
        <FeatureCard
          icon={Bot}
          title="Insights com evidência"
          description="Cada diagnóstico liga evidência, interpretação e recomendação, com rejeição de números inventados pelo modelo."
          tone="success"
        />
        <FeatureCard
          icon={SlidersHorizontal}
          title="Otimizações aprovadas"
          description="Propostas com limites por plano, decisão registrada e rollback quando tecnicamente suportado."
          tone="warning"
        />
        <FeatureCard
          icon={MessagesSquare}
          title="Assistente"
          description="Converse sobre os resultados e sobre o que o cliente relatou, sempre no contexto do diagnóstico."
        />
        <FeatureCard
          icon={FileText}
          title="Relatórios"
          description="Resumos semanais e mensais com snapshot imutável, exportação em PDF e endpoint agendável protegido."
        />
        <FeatureCard
          icon={ShieldCheck}
          title="Acesso por organização"
          description="Membros e permissões por organização, com isolamento de dados e registro de auditoria."
        />
      </section>

      <section className="mt-20">
        <SectionHeading
          eyebrow="Planos"
          title="Planos por capacidade"
          description="Valores mensais em reais, definidos no servidor. O ciclo anual é cobrado em 12 parcelas com desconto."
        />
        <div className="grid gap-4 md:grid-cols-3">
          {PLANS.map((plan) => (
            <article
              key={plan.code}
              className="atm-surface-raised flex h-full flex-col rounded-2xl border border-border/80 p-6 shadow-[var(--atm-shadow-sm)]"
            >
              <h3 className="text-lg font-semibold tracking-tight">{plan.name}</h3>
              <p className="atm-numeric mt-4 text-3xl font-semibold">
                {plan.priceLabel.split("/")[0]}
                <span className="ml-1 text-sm font-normal text-muted-foreground">/mês</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{plan.priceLabel}</p>
              <p className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground">
                {plan.description}
              </p>
              <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
                <li>{plan.limits.maxAdAccounts} conta(s) de anúncios</li>
                <li>{plan.limits.maxUsers} usuário(s) na equipe</li>
                <li>
                  {plan.limits.maxAiRequestsPerMonth === null
                    ? "IA sem limite mensal"
                    : `${plan.limits.maxAiRequestsPerMonth} usos de IA/mês`}
                </li>
                <li>
                  {plan.limits.maxReportsPerMonth === null
                    ? "Relatórios sem limite"
                    : `${plan.limits.maxReportsPerMonth} relatórios/mês`}
                </li>
              </ul>
              <p className="mt-6">
                <InlineLink href={`/cadastro?plano=${plan.code}`}>Começar com {plan.name}</InlineLink>
              </p>
            </article>
          ))}
        </div>
      </section>

      <TransparencyNote>
        A cobrança real depende das credenciais do gateway de pagamento configuradas no servidor.
        Sem essa configuração, a plataforma funciona em modo demonstração e a interface avisa que
        não há cobrança. A execução automática de otimizações também exige liberação explícita.
      </TransparencyNote>

      <p className="mt-8">
        <InlineLink href="/home">Voltar para a visão geral</InlineLink>
      </p>
    </PublicShell>
  );
}

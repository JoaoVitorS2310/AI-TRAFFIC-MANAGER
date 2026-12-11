import { headers } from "next/headers";
import type { Metadata } from "next";
import { auth } from "@/server/auth/auth";
import { getDemoDashboardData, DEMO_LABEL } from "@/lib/demo/dashboard";
import { PLANS, PREMIUM_FEATURES } from "@/lib/plans/catalog";
import TealTreasuryLanding, { type TtlPaletteInput } from "@/components/ui/teal-treasury-landing";
import { Pricing } from "@/components/ui/pricing";

export const metadata: Metadata = {
  title: "Tráfego pago com IA para clínicas em Goiânia",
  description:
    "Campanhas Meta Ads, métricas consolidadas e diagnósticos de IA para clínicas em Goiânia. A IA propõe, você aprova.",
  alternates: { canonical: "/" },
};

/** Paleta da landing alinhada à identidade do produto: teal, tinta naval e âmbar. */
const BRAND_PALETTE: TtlPaletteInput = {
  page: "#f3f7fa",
  paper: "#ffffff",
  ink: "#0b1626",
  muted: "#566b82",
  rule: "#d9e3ed",
  deep: "#07121f",
  deepInk: "#f1f7ff",
  deepMuted: "#93a6c6",
  gold: "#0e7c86",
  lilac: "#dff4f2",
  lilacInk: "#0b3b3e",
  accent: "#0e7c86",
  accentInk: "#ffffff",
  good: "#0d7a4d",
  chart: ["#0e7c86", "#35b8c9", "#8fd9df"],
  glow: ["#b8ece8", "#ffe0b8", "#d8d9ff"],
};

export default async function HomePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const authenticated = Boolean(session);
  const data = getDemoDashboardData();
  const date = data.period.end.slice(0, 10);

  const pricingPlans = PLANS.map((plan) => ({
    name: plan.name,
    price: (plan.priceCents / 100).toFixed(2),
    yearlyPrice: (plan.yearlyPriceCents / 100).toFixed(2),
    annualDiscountPercent: plan.annualDiscountPercent,
    period: "per month",
    features: [
      `${plan.limits.maxAdAccounts} conta(s) de anúncios`,
      `${plan.limits.maxUsers} usuário(s) na equipe`,
      plan.limits.maxAiRequestsPerMonth === null ? "IA ilimitada" : `${plan.limits.maxAiRequestsPerMonth} usos de IA/mês`,
      plan.limits.maxOptimizationExecutionsPerMonth === null ? "Otimizações ilimitadas" : `${plan.limits.maxOptimizationExecutionsPerMonth} otimização(ão)/mês`,
      plan.limits.maxReportsPerMonth === null ? "Relatórios ilimitados" : `${plan.limits.maxReportsPerMonth} relatórios/mês`,
      plan.limits.chatHistoryRetentionDays === null ? "Histórico ilimitado" : `${plan.limits.chatHistoryRetentionDays} dias de histórico`,
      ...(plan.code === "PREMIUM" ? [PREMIUM_FEATURES[0].label] : []),
    ],
    description: plan.description,
    buttonText: "Começar",
    href: `/cadastro?plano=${plan.code}`,
    annualHref: authenticated
      ? `/pagamento?plano=${plan.code}&ciclo=anual`
      : `/cadastro?plano=${plan.code}&ciclo=anual`,
    isPopular: plan.code === "PRO",
  }));

  return (
    <TealTreasuryLanding
      brand="AI Traffic Manager"
      palette={BRAND_PALETTE}
      fund="Operação de tráfego pago"
      height="100svh"
      nav={{
        products: [
          { label: "Painel", text: "Visão geral das campanhas e métricas consolidadas.", href: "/dashboard" },
          { label: "Assistente de IA", text: "Converse sobre os resultados da sua operação.", href: "/chat/assistente" },
          { label: "Insights", text: "Diagnósticos com evidência e recomendação.", href: "/ai" },
        ],
        links: [
          { label: "Planos", href: "#pricing" },
          { label: "Como funciona", href: "/home" },
          { label: "Serviços", href: "/servicos" },
          { label: "Sobre", href: "/sobre" },
          { label: "Perguntas", href: "#faq" },
        ],
        login: authenticated ? { label: "Painel", href: "/dashboard" } : { label: "Entrar", href: "/login" },
        cta: authenticated ? { label: "Escolher plano", href: "#pricing" } : { label: "Criar conta", href: "/cadastro" },
      }}
      hero={{
        title: "Tráfego pago,\n*uma* leitura clara",
        text: "Investimento, leads e custo por lead em um painel vivo. A IA explica cada achado e pede aprovação antes de qualquer mudança.",
        primary: { label: "Ver o painel", href: "#dashboard" },
        secondary: { label: "Ver planos", href: "#pricing" },
      }}
      accounts={data.campaigns.map((campaign) => ({
        id: campaign.id,
        name: campaign.name,
        kind: `Campanha Meta Ads · ${DEMO_LABEL}`,
        balance: campaign.spendCents,
      }))}
      activity={data.campaigns.map((campaign) => ({
        id: campaign.id,
        date,
        text: campaign.name,
        account: campaign.name,
        amount: -campaign.spendCents,
        status: "Settled" as const,
      }))}
      benefits={{
        label: "Leitura consolidada",
        text: "Você não precisa de mais uma planilha. Precisa de *evidência* antes de mexer no orçamento.",
        stats: [
          { value: data.current.spendCents / 1_000_000, prefix: "R$ ", suffix: "mi", decimals: 2, label: "Investimento no período" },
          { value: data.current.leads, label: "Leads qualificados no período" },
          { value: data.current.cplCents / 100, prefix: "R$ ", decimals: 2, label: "CPL médio" },
        ],
      }}
      features={{
        label: "Como funciona",
        items: [
          { title: "Conecte", text: "Autorize sua conta do Meta Ads pelo OAuth oficial, com tokens cifrados no servidor." },
          { title: "Entenda", text: "A IA cruza investimento, leads, criativos e localização e mostra a evidência de cada achado." },
          { title: "Decida", text: "Aprovar, rejeitar ou ajustar. Nenhuma alteração acontece sem a sua confirmação." },
        ],
      }}
      coverage={null}
      pricingSlot={
        <Pricing
          plans={pricingPlans}
          authenticated={authenticated}
          title="Planos por capacidade"
          description={"Escolha o plano que acompanha o tamanho da sua operação.\nMensal sem fidelidade ou anual em 12 parcelas com desconto."}
        />
      }
      pricing={null}
      faq={{
        title: "Perguntas diretas",
        items: [
          { q: "O painel já está conectado à minha conta da Meta?", a: "Não por padrão. A integração usa OAuth oficial e depende das credenciais configuradas. Até lá, as telas mostram dados de demonstração rotulados." },
          { q: "A IA muda minhas campanhas sozinha?", a: "Não. Ela diagnostica e propõe. Cada proposta precisa de aprovação, e a execução vem desabilitada por configuração." },
          { q: "Os números são reais?", a: `São de ${DEMO_LABEL.toLowerCase()} enquanto não houver uma conta da Meta conectada. Nenhum número é apresentado como resultado real.` },
          { q: "Preciso de chave de IA?", a: "O provedor padrão é o Gemini, no nível gratuito. Sem chave, a plataforma usa respostas determinísticas por regras." },
        ],
        contact: "Fale com o administrador da sua organização para liberar a execução de otimizações.",
      }}
      cta={{
        title: "Pronto para enxergar\n*o que os números escondem*?",
        text: "Crie sua conta e configure a organização em poucos minutos.",
        button: "Criar conta",
        secondary: { label: "Entrar", href: "/login" },
      }}
      operating={null}
      resources={{
        title: "Recursos",
        items: [
          { title: "Visão geral", tag: "Painel", art: "dashboard", href: "/dashboard" },
          { title: "Relatórios", tag: "Entrega", art: "report", href: "/reports" },
          { title: "Otimizações", tag: "Decisão", art: "line", href: "/optimizations" },
          { title: "Assistente de IA", tag: "Conversa", art: "multi", href: "/chat/assistente" },
        ],
      }}
      footer={{
        columns: [
          { title: "Produto", links: [
            { label: "Visão geral", href: "/home" },
            { label: "Painel", href: "/dashboard" },
            { label: "Insights", href: "/ai" },
            { label: "Planos", href: "#pricing" },
          ] },
          { title: "Aprenda", links: [
            { label: "Como funciona", href: "/home" },
            { label: "Capacidades", href: "/servicos" },
            { label: "Sobre o produto", href: "/sobre" },
            { label: "Guias", href: "/blog" },
          ] },
          { title: "Conta", links: [
            { label: "Criar conta", href: "/cadastro" },
            { label: "Entrar", href: "/login" },
            { label: "Ajuda", href: "/contato" },
            { label: "Configurações", href: "/settings" },
          ] },
          { title: "Perguntas", links: [{ label: "FAQ", href: "#faq" }, { label: "Planos", href: "#pricing" }] },
        ],
        legal: `Interface em português brasileiro · ${DEMO_LABEL.toLowerCase()} nos dados de exemplo · nenhum resultado é prometido.`,
      }}
    />
  );
}

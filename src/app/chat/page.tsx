import { getDemoDashboardData, DEMO_LABEL } from "@/lib/demo/dashboard";
import { PLANS, PREMIUM_FEATURES } from "@/lib/plans/catalog";
import TealTreasuryLanding, { type TtlPaletteInput } from "@/components/ui/teal-treasury-landing";
import { Pricing } from "@/components/ui/pricing";

export const metadata = { title: "Painel de tráfego" };

/** Mesma estrutura de tokens da referência, em azul escuro / azul claro. */
const BLUE_PALETTE: TtlPaletteInput = {
  page: "#f2f7fc",
  paper: "#ffffff",
  ink: "#0f2a4a",
  muted: "#5b7186",
  rule: "#d8e4f0",
  deep: "#0b2447",
  deepInk: "#f1f7ff",
  deepMuted: "#9db8d4",
  gold: "#2f7fd1",
  lilac: "#cfe6fb",
  lilacInk: "#0f2a4a",
  accent: "#0f5bb3",
  accentInk: "#ffffff",
  good: "#1f8a63",
  chart: ["#0f5bb3", "#5aa9e6", "#9dc8ef"],
  glow: ["#cfe6fb", "#bcd9f5", "#dbeafe"],
};

export default function ChatPage() {
  const data = getDemoDashboardData();
  const featured = PLANS.find((plan) => plan.code === "PRO") ?? PLANS[1];
  const date = data.period.end.slice(0, 10);

  const pricingPlans = PLANS.map((plan) => ({
    name: plan.name,
    price: (plan.priceCents / 100).toFixed(2),
    yearlyPrice: ((plan.priceCents * 12) / 100).toFixed(2),
    period: "per month",
    features: [
      `${plan.limits.maxAdAccounts} conta(s) de anúncios`,
      `${plan.limits.maxUsers} usuário(s) na equipe`,
      `${plan.limits.maxProposalsPerMonth} propostas/mês`,
      plan.limits.maxReportsPerMonth === null ? "Relatórios ilimitados" : `${plan.limits.maxReportsPerMonth} relatórios/mês`,
      plan.limits.chatHistoryRetentionDays === null ? "Histórico ilimitado" : `${plan.limits.chatHistoryRetentionDays} dias de histórico`,
      ...(plan.code === "PREMIUM" ? [PREMIUM_FEATURES[0].label] : []),
    ],
    description: plan.description,
    buttonText: "Começar",
    href: "/cadastro",
    isPopular: plan.code === "PRO",
  }));

  return (
    <TealTreasuryLanding
      brand="AI Traffic Manager"
      palette={BLUE_PALETTE}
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
          { label: "Perguntas", href: "#faq" },
        ],
        login: { label: "Assistente", href: "/chat/assistente" },
        cta: { label: "Abrir painel", href: "/dashboard" },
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
      coverage={{
        title: "Controle de orçamento, com aprovação",
        limit: 40000,
        perBank: 250,
        items: [
          { title: "Limites por campanha", text: "Cada campanha tem seu próprio teto diário e alertas de desvio." },
          { title: "Aprovação humana", text: "Nenhuma otimização é aplicada sem um usuário autorizado." },
          { title: "Rastreabilidade", text: "Cada decisão fica registrada no histórico da conta." },
          { title: "Origem dos números", text: `Os valores desta demonstração vêm de um gerador local (${DEMO_LABEL.toLowerCase()}).` },
        ],
      }}
      pricingSlot={
        <Pricing
          plans={pricingPlans}
          title="Planos por capacidade"
          description="Escolha o plano que acompanha o tamanho da sua operação.\nAssinaturas mensais em BRL, cobradas pelo Stripe."
        />
      }
      pricing={{
        label: "Planos",
        price: featured.priceLabel.replace("/mês", ""),
        unit: "por mês",
        intro: "Assinaturas mensais em BRL, cobradas pelo Stripe. A diferença é operacional: contas, equipe, propostas e limites de alteração.",
        items: [
          `${featured.limits.maxAdAccounts} conta(s) de anúncios`,
          `${featured.limits.maxUsers} usuário(s) na equipe`,
          `${featured.limits.maxProposalsPerMonth} propostas/mês`,
          `${featured.limits.maxReportsPerMonth} relatórios/mês`,
          `${featured.limits.chatHistoryRetentionDays} dias de histórico`,
          PREMIUM_FEATURES[0].label,
        ],
        annual: null,
        note: "Não anunciamos descontos ou garantias. A execução automática exige aprovação e configuração explícita.",
      }}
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
          { title: "Produto", links: [{ label: "Painel", href: "/dashboard" }, { label: "Insights", href: "/ai" }, { label: "Planos", href: "#pricing" }] },
          { title: "Inteligência", links: [{ label: "Assistente", href: "/chat/assistente" }, { label: "Otimizações", href: "/optimizations" }, { label: "Relatórios", href: "/reports" }] },
          { title: "Conta", links: [{ label: "Criar conta", href: "/cadastro" }, { label: "Entrar", href: "/login" }, { label: "Configurações", href: "/settings" }] },
          { title: "Perguntas", links: [{ label: "FAQ", href: "#faq" }, { label: "Planos", href: "#pricing" }] },
        ],
        legal: `Interface em português brasileiro · ${DEMO_LABEL.toLowerCase()} nos dados de exemplo · nenhum resultado é prometido.`,
      }}
    />
  );
}

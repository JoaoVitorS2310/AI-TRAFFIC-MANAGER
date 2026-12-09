"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, Check, CreditCard, ExternalLink, Link2, Loader2, ShieldCheck, Sparkles, Target } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { slugify } from "@/lib/slugify";
import { PLANS } from "@/lib/plans/catalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const steps = [
  { label: "Perfil", icon: Sparkles },
  { label: "Organização", icon: Building2 },
  { label: "Meta Ads", icon: ShieldCheck },
  { label: "Plano", icon: CreditCard },
  { label: "Seu negócio", icon: Target },
];

const objectives = [
  "Gerar mais leads qualificados",
  "Reduzir custo por lead",
  "Aumentar vendas / conversões",
  "Melhorar reconhecimento da marca",
];

export function OnboardingFlow({
  initialStep = 0,
  organizationReady = false,
  initialPlan,
  initialProfile,
  initialCycle = "monthly",
}: {
  initialStep?: number;
  organizationReady?: boolean;
  initialPlan?: string;
  initialProfile?: string | null;
  initialCycle?: "monthly" | "annual";
}) {
  const router = useRouter();
  const [step, setStep] = useState(initialStep);
  const [trafficProfile, setTrafficProfile] = useState<"manager" | "beginner">(initialProfile === "beginner" ? "beginner" : "manager");
  const [metaToken, setMetaToken] = useState("");
  const [metaLoading, setMetaLoading] = useState(false);
  const [metaMessage, setMetaMessage] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [plan, setPlan] = useState(initialPlan ?? "PRO");
  const [industry, setIndustry] = useState("");
  const [objective, setObjective] = useState(objectives[0]);
  const [cities, setCities] = useState("Goiânia, GO");
  const [accountCount, setAccountCount] = useState("1");
  const [monthlyInvestment, setMonthlyInvestment] = useState("");
  const [mainChallenge, setMainChallenge] = useState("");
  const [audience, setAudience] = useState("");
  const [competitors, setCompetitors] = useState("");
  const [whatsappFlow, setWhatsappFlow] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkoutConfigured, setCheckoutConfigured] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/billing/config")
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: { configured?: boolean } | null) => {
        if (active && payload) setCheckoutConfigured(Boolean(payload.configured));
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  async function createOrganization(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const result = await authClient.organization.create({
      name,
      slug: `${slugify(slug) || "organizacao"}-${Math.random().toString(36).slice(2, 6)}`,
    });
    if (result.error || !result.data) {
      setError(result.error?.message ?? "Não foi possível criar a organização.");
      setLoading(false);
      return;
    }
    await authClient.organization.setActive({ organizationId: result.data.id });
    setStep(2);
    setLoading(false);
  }

  async function saveMetaToken(event: FormEvent) {
    event.preventDefault();
    setMetaLoading(true);
    setMetaMessage(null);
    try {
      const response = await fetch("/api/integrations/meta/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: metaToken.trim() }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível salvar o token.");
      setMetaMessage("Token validado e salvo com segurança no servidor.");
      setMetaToken("");
    } catch (cause) {
      setMetaMessage(cause instanceof Error ? cause.message : "Não foi possível salvar o token.");
    } finally {
      setMetaLoading(false);
    }
  }

  function choosePlan(nextPlan: string) {
    setPlan(nextPlan);
    setError(null);
    // O plano só é ativado depois do pagamento, na página /pagamento.
    router.push(`/pagamento?plano=${nextPlan}${initialCycle === "annual" ? "&ciclo=anual" : ""}`);
  }

  async function finish(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/onboarding/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trafficProfile,
          industry,
          objective,
          cities: cities.split(",").map((item) => item.trim()).filter(Boolean),
          accountCount,
          monthlyInvestment,
          mainChallenge,
          audience: audience || null,
          competitors: competitors || null,
          whatsappFlow: whatsappFlow || null,
          notes: notes || null,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível salvar as respostas.");
      router.replace("/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível concluir.");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <ol className="flex flex-wrap gap-2" aria-label="Etapas da configuração">
        {steps.map((item, index) => (
          <li key={item.label} className="flex-1 min-w-32">
            <div
              className={cn(
                "flex items-center gap-2 rounded-sm border px-3 py-2 text-xs font-medium transition-colors",
                index === step
                  ? "border-primary bg-primary-soft text-primary"
                  : index < step
                    ? "border-success/30 bg-success-soft text-success"
                    : "border-border bg-card text-muted-foreground",
              )}
              aria-current={index === step ? "step" : undefined}
            >
              {index < step ? <Check aria-hidden className="size-4" /> : <item.icon aria-hidden className="size-4" />}
              {item.label}
            </div>
          </li>
        ))}
      </ol>

      {error && <Alert variant="destructive" role="alert">{error}</Alert>}

      {step === 0 && (
        <div className="atm-state-in flex flex-col gap-5">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Como você trabalha com tráfego pago?</h2>
            <p className="mt-1 text-sm text-muted-foreground">Sua resposta define a experiência que você verá daqui em diante.</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {([
              { id: "manager" as const, title: "Sou gestor de tráfego", text: "Já gerencio campanhas para empresas ou clientes e quero acompanhar contas, resultados e insights." },
              { id: "beginner" as const, title: "Quero começar no tráfego pago", text: "Nunca trabalhei com tráfego pago. Quero aprender e criar minhas primeiras campanhas com ajuda da IA." },
            ]).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => { setTrafficProfile(option.id); setStep(1); }}
                className={cn(
                  "flex flex-col rounded-xl border p-5 text-left transition-transform hover:-translate-y-px",
                  trafficProfile === option.id ? "border-primary bg-primary-soft" : "border-border bg-card",
                )}
              >
                <span className="text-base font-semibold">{option.title}</span>
                <span className="mt-2 text-sm leading-relaxed text-muted-foreground">{option.text}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 1 && (
        <form onSubmit={createOrganization} className="atm-state-in flex flex-col gap-5">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Crie sua organização</h2>
            <p className="mt-1 text-sm text-muted-foreground">Cada organização isola seus dados, equipe e contas de anúncios.</p>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="org-name" className="text-sm font-medium">Nome da empresa ou conta</label>
            <Input id="org-name" required value={name} onChange={(e) => { setName(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} placeholder="Minha Clínica" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="org-slug" className="text-sm font-medium">Identificador</label>
            <Input id="org-slug" required value={slug} onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }} placeholder="minha-clinica" />
          </div>
          <Button type="submit" loading={loading} className="w-full">
            Continuar para plano
          </Button>
        </form>
      )}

      {step === 2 && (
        <div className="atm-state-in flex flex-col gap-5">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Conecte sua conta do Meta Ads</h2>
            <p className="mt-1 text-sm text-muted-foreground">A IA precisa dos dados das campanhas para explicar o que aconteceu. Token cifrado no servidor.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <a href="/api/integrations/meta/oauth/start">Conectar conta <ExternalLink aria-hidden className="size-4" /></a>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/ajuda/meta-ads">Como fazer?</Link>
            </Button>
          </div>
          <form onSubmit={saveMetaToken} className="flex flex-col gap-3">
            <label htmlFor="onboarding-meta-token" className="text-sm font-medium">Ou informe um token de acesso</label>
            <Input id="onboarding-meta-token" type="password" value={metaToken} onChange={(event) => setMetaToken(event.target.value)} placeholder="Token do Graph API" maxLength={4000} />
            <Button type="submit" variant="outline" disabled={metaLoading || metaToken.trim().length < 20}>
              {metaLoading ? <Loader2 aria-hidden className="animate-spin" /> : <Link2 aria-hidden className="size-4" />}
              Salvar integração
            </Button>
          </form>
          {metaMessage && <p role="status" className="text-sm text-muted-foreground">{metaMessage}</p>}
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <Button onClick={() => setStep(3)}>Continuar para o plano</Button>
            <Button variant="ghost" onClick={() => setStep(3)}>Pular por agora</Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="atm-state-in flex flex-col gap-5">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Escolha seu plano</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {checkoutConfigured
                ? "Você será levado ao checkout seguro do Stripe. Os limites entram em vigor após a confirmação do pagamento."
                : "Modo de demonstração: os limites entram em vigor imediatamente, sem cobrança."}
            </p>
          </div>
          <Alert variant={checkoutConfigured ? "info" : "warning"} title={checkoutConfigured ? "Assinatura mensal" : "Pagamento não configurado"}>
            {checkoutConfigured
              ? "O pagamento é processado pelo Stripe em BRL. O acesso ao plano começa quando o webhook confirmar a assinatura."
              : "Sem chave do Stripe, a seleção apenas define os limites da conta para demonstração."}
          </Alert>
          <div className="grid gap-3 md:grid-cols-3">
            {PLANS.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => void choosePlan(item.code)}
                disabled={loading}
                className={cn(
                  "flex flex-col rounded-lg border p-4 text-left transition-all ",
                  item.code === "PRO" ? "border-primary bg-primary-soft" : "border-border bg-card",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{item.name}</span>
                  {item.code === "PRO" && <Badge variant="primary">Recomendado</Badge>}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                <p className="mt-4 text-lg font-semibold tracking-tight">{item.priceLabel}</p>
                <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                  <li>{item.limits.maxAdAccounts} conta(s) de anúncios</li>
                  <li>{item.limits.maxUsers} usuário(s)</li>
                  <li>{item.limits.maxProposalsPerMonth} propostas/mês</li>
                  <li>
                    {item.limits.maxReportsPerMonth === null
                      ? "Relatórios ilimitados"
                      : `${item.limits.maxReportsPerMonth} relatórios/mês`}
                  </li>
                  <li>
                    {item.limits.chatHistoryRetentionDays === null
                      ? "Histórico ilimitado"
                      : `Histórico de ${item.limits.chatHistoryRetentionDays} dias`}
                  </li>
                </ul>
                {item.code === "PREMIUM" && (
                  <Badge variant="primary" className="mt-3 w-fit">Execução de otimizações inclusa</Badge>
                )}
                {plan === item.code && <span className="mt-4 text-xs font-semibold text-primary">Selecionado</span>}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            <Sparkles aria-hidden className="mr-1 inline size-3" />
            Profissional é o recomendado para gestores que operam mais de uma conta; não afirmamos qual plano
            mais vende porque não há dados de vendas reais.
          </p>
          <Button variant="ghost" onClick={() => setStep(0)} disabled={loading}>
            <ArrowLeft aria-hidden /> Voltar
          </Button>
        </div>
      )}

      {step === 4 && (
        <form onSubmit={finish} className="atm-state-in flex flex-col gap-5">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Conte sobre o seu negócio</h2>
            <p className="mt-1 text-sm text-muted-foreground">Essas respostas ajudam a IA a adaptar diagnósticos ao seu contexto real.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="industry" className="text-sm font-medium">Com o que você trabalha?</label>
              <Input id="industry" required value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="Ex.: clínica estética, e-commerce, educação" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="objective" className="text-sm font-medium">Objetivo principal</label>
              <select id="objective" value={objective} onChange={(e) => setObjective(e.target.value)} className="h-10 w-full rounded-sm border border-input bg-card px-3 text-sm">
                {objectives.map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="cities" className="text-sm font-medium">Cidades atendidas</label>
              <Input id="cities" required value={cities} onChange={(e) => setCities(e.target.value)} placeholder="Goiânia, GO; Anápolis, GO" />
              <p className="text-xs text-muted-foreground">Separe por vírgula.</p>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="accounts" className="text-sm font-medium">Contas de anúncios</label>
              <select id="accounts" value={accountCount} onChange={(e) => setAccountCount(e.target.value)} className="h-10 w-full rounded-sm border border-input bg-card px-3 text-sm">
                <option value="1">1 conta</option>
                <option value="2-5">2 a 5 contas</option>
                <option value="6+">6 ou mais contas</option>
              </select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="investment" className="text-sm font-medium">Investimento mensal aproximado</label>
              <Input id="investment" required value={monthlyInvestment} onChange={(e) => setMonthlyInvestment(e.target.value)} placeholder="Ex.: até R$ 5.000 / R$ 5.000 a R$ 20.000" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="challenge" className="text-sm font-medium">Maior desafio hoje</label>
            <Textarea id="challenge" required value={mainChallenge} onChange={(e) => setMainChallenge(e.target.value)} placeholder="Ex.: muitos leads, mas poucos respondem no WhatsApp" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="audience" className="text-sm font-medium">Público ideal (opcional)</label>
              <Input id="audience" value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="Ex.: mulheres 30-50, renda B/C" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="competitors" className="text-sm font-medium">Concorrentes (opcional)</label>
              <Input id="competitors" value={competitors} onChange={(e) => setCompetitors(e.target.value)} placeholder="Nomes ou perfis que você acompanha" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="whatsapp" className="text-sm font-medium">Como é o atendimento no WhatsApp? (opcional)</label>
            <Input id="whatsapp" value={whatsappFlow} onChange={(e) => setWhatsappFlow(e.target.value)} placeholder="Ex.: resposta em até 10 min, 1 seller" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="notes" className="text-sm font-medium">Mais algo que a IA deveria saber? (opcional)</label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={loading}>
              Concluir e abrir painel <ArrowRight aria-hidden />
            </Button>
            <Button type="button" variant="ghost" onClick={() => setStep(1)} disabled={loading}>
              <ArrowLeft aria-hidden /> Voltar
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

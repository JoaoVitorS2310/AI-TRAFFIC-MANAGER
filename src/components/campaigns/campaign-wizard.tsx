"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const TOTAL_STEPS = 6;

const questions = [
  {
    title: "Com o que você trabalha?",
    help: "Pode ser o que você vende ou o serviço que oferece. Se não souber, descobrimos juntos.",
  },
  {
    title: "Qual é o seu objetivo?",
    help: "Escolha o que você mais quer agora. Uma coisa de cada vez.",
  },
  {
    title: "Qual cidade ou região você quer atingir?",
    help: "Pode ser uma cidade, um bairro ou uma região. Isso ajuda a escolher quem vai ver.",
  },
  {
    title: "Você já tem Instagram, página ou site? Qual link?",
    help: "Se tiver, cole o link aqui. Se não tiver, tudo bem: marque a opção abaixo.",
  },
  {
    title: "Já tem vídeo para o anúncio ou quer que a IA te guie?",
    help: "Não precisa ter nada pronto. A ideia é só saber por onde começar.",
  },
  {
    title: "Quanto você pode investir por mês?",
    help: "É só uma orientação para o resumo. Nenhum valor é cobrado aqui.",
  },
] as const;

const objectives = [
  { id: "seguidores", label: "Seguidores no Instagram", hint: "Mais pessoas acompanhando sua conta." },
  { id: "whatsapp", label: "Contatos no WhatsApp", hint: "Pessoas iniciando uma conversa com você." },
  { id: "site", label: "Vendas no site", hint: "Pessoas acessando sua loja ou página de venda." },
  { id: "mensagens", label: "Mensagens", hint: "Conversas começadas com o seu negócio." },
  { id: "perfil", label: "Visitas ao perfil", hint: "Mais gente conhecendo o seu perfil." },
] as const;

type ObjectiveId = (typeof objectives)[number]["id"];

const videoOptions = [
  { id: "tenho", label: "Já tenho um vídeo", hint: "Você pode usar algo que já gravou." },
  { id: "guia", label: "Quero que a IA me guie", hint: "Sem vídeo ainda: você recebe ideias de roteiro e imagem." },
] as const;

type VideoId = (typeof videoOptions)[number]["id"];

const placements: Record<ObjectiveId, string> = {
  seguidores: "Instagram — anúncio voltado a ganhar seguidores.",
  whatsapp: "Instagram e Facebook — anúncio voltado a conversas no WhatsApp.",
  site: "Instagram e Facebook — anúncio voltado a visitas ao seu site.",
  mensagens: "Instagram e Facebook — anúncio com botão de mensagem.",
  perfil: "Instagram — anúncio voltado a visitas ao perfil.",
};

interface Answers {
  niche: string;
  nicheUnknown: boolean;
  objective: ObjectiveId | null;
  city: string;
  link: string;
  noLink: boolean;
  video: VideoId | null;
  budget: string;
  budgetUnknown: boolean;
}

const initialAnswers: Answers = {
  niche: "",
  nicheUnknown: false,
  objective: null,
  city: "",
  link: "",
  noLink: false,
  video: null,
  budget: "",
  budgetUnknown: false,
};

type View = "questions" | "summary" | "saved";

type WizardDraft = { step: number; view: View; answers: Answers; reviewing: boolean };
const DRAFT_KEY = "sharkflow.campaign.draft";

function readDraft(): WizardDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WizardDraft>;
    if (!parsed.answers || typeof parsed.answers !== "object") return null;
    return {
      step: typeof parsed.step === "number" ? parsed.step : 0,
      view: parsed.view === "summary" || parsed.view === "saved" ? parsed.view : "questions",
      answers: { ...initialAnswers, ...parsed.answers },
      reviewing: Boolean(parsed.reviewing),
    };
  } catch {
    return null;
  }
}

export function CampaignWizard() {
  const router = useRouter();
  const uid = useId();
  const ids = {
    question: `${uid}-question`,
    help: `${uid}-help`,
    error: `${uid}-error`,
    niche: `${uid}-niche`,
    nicheExamples: `${uid}-niche-examples`,
    objective: `${uid}-objective`,
    city: `${uid}-city`,
    link: `${uid}-link`,
    video: `${uid}-video`,
    budget: `${uid}-budget`,
  };

  const [step, setStep] = useState<number>(() => {
    const saved = readDraft();
    return saved ? Math.min(saved.step, TOTAL_STEPS - 1) : 0;
  });
  const [view, setView] = useState<View>(() => readDraft()?.view ?? "questions");
  const [reviewing, setReviewing] = useState<boolean>(() => readDraft()?.reviewing ?? false);
  const [answers, setAnswers] = useState<Answers>(() => readDraft()?.answers ?? initialAnswers);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const previousStep = useRef(0);
  const reducedMotion = useReducedMotion();
  const direction = step >= previousStep.current ? 1 : -1;

  useEffect(() => {
    previousStep.current = step;
  }, [step]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step, view]);

  /** Salva automaticamente cada resposta: sair no meio não perde mais nada. */
  useEffect(() => {
    const draft: WizardDraft = { step, view, answers, reviewing };
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Sem armazenamento, o wizard segue funcionando nesta sessão.
    }
  }, [step, view, answers, reviewing]);

  const describedBy = [
    ids.help,
    step === 0 ? ids.nicheExamples : null,
    error ? ids.error : null,
  ].filter(Boolean).join(" ") || undefined;
  const progress = ((step + 1) / TOTAL_STEPS) * 100;

  function update<K extends keyof Answers>(key: K, value: Answers[K]) {
    setAnswers((current) => ({ ...current, [key]: value }));
    setError(null);
  }

  function validate(): string | null {
    if (step === 0 && !answers.niche.trim() && !answers.nicheUnknown) {
      return "Escreva com o que você trabalha ou marque “Não sei, me ajuda”.";
    }
    if (step === 1 && !answers.objective) {
      return "Escolha um objetivo para continuar.";
    }
    if (step === 2 && !answers.city.trim()) {
      return "Informe a cidade ou região que você quer atingir.";
    }
    if (step === 4 && !answers.video) {
      return "Escolha uma opção sobre o vídeo para continuar.";
    }
    if (step === 5 && !answers.budget.trim() && !answers.budgetUnknown) {
      return "Informe um valor aproximado ou marque “Prefiro não informar agora”.";
    }
    return null;
  }

  function handleContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (view !== "questions") return;

    const message = validate();
    if (message) {
      setError(message);
      return;
    }

    setError(null);
    if (reviewing) {
      setReviewing(false);
      setView("summary");
      return;
    }
    if (step === TOTAL_STEPS - 1) {
      setView("summary");
      return;
    }
    setStep(step + 1);
  }

  function goBack() {
    setError(null);
    if (reviewing) {
      setReviewing(false);
      setView("summary");
      return;
    }
    if (step > 0) setStep(step - 1);
  }

  function correct(targetStep: number) {
    setError(null);
    setReviewing(true);
    setStep(targetStep);
    setView("questions");
  }

  const objectiveLabel = objectives.find((item) => item.id === answers.objective)?.label ?? "Não informado";
  const nicheLabel = answers.nicheUnknown ? "Vamos descobrir juntos com a IA" : answers.niche.trim() || "Não informado";
  const cityLabel = answers.city.trim() || "Não informado";
  const linkLabel = answers.link.trim() || (answers.noLink ? "Não tenho" : "Não informado");
  const budgetLabel = answers.budgetUnknown ? "Prefiro não informar agora" : answers.budget.trim() || "Não informado";
  const placementLabel = answers.objective ? placements[answers.objective] : "Não informado";

  const needed: string[] = [
    answers.video === "tenho"
      ? "Seu vídeo já gravado, para servir de ponto de partida."
      : "Um roteiro de vídeo ou imagem: a IA te guia com ideias.",
  ];
  if (!answers.link.trim()) {
    needed.push("Um link (Instagram, página ou site), se você quiser informar depois.");
  }
  needed.push("Sua conferência final antes de qualquer publicação.");

  async function savePlan() {
    const answersPayload = {
      objective: objectiveLabel,
      niche: nicheLabel,
      city: cityLabel,
      link: linkLabel,
      budget: budgetLabel,
      video: answers.video === "tenho" ? "Vídeo próprio" : "Roteiro guiado pela IA",
      placements: placementLabel,
      needed,
    };
    const localPlan = {
      ...answersPayload,
      destination:
        answers.objective === "whatsapp" && answers.link.trim()
          ? `wa.me com mensagem pré-preenchida (${answers.link.trim()})`
          : answers.link.trim() || "A definir",
      savedAt: new Date().toISOString(),
    };
    try {
      sessionStorage.setItem("sharkflow.campaign.plan", JSON.stringify(localPlan));
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // Armazenamento bloqueado: a revisão avisa que o plano não foi guardado.
    }
    try {
      const response = await fetch("/api/campaign-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: answersPayload }),
      });
      if (response.ok) {
        const raw = await response.text();
        let payload: { plan?: { id?: string } } = {};
        try { payload = raw ? (JSON.parse(raw) as typeof payload) : {}; } catch { payload = {}; }
        if (payload.plan?.id) sessionStorage.setItem("sharkflow.campaign.planId", payload.plan.id);
      }
    } catch {
      // O plano local continua disponível; a tela de publicação avisa se não houver plano salvo.
    }
    router.push("/campanha/revisar");
  }

  const summaryRows = [
    { key: "objetivo", label: "Objetivo", value: objectiveLabel, step: 1 },
    { key: "publico", label: "Público", value: nicheLabel, step: 0 },
    { key: "cidade", label: "Cidade ou região", value: cityLabel, step: 2 },
    { key: "link", label: "Seu link", value: linkLabel, step: 3 },
    { key: "orcamento", label: "Orçamento por mês", value: budgetLabel, step: 5 },
    { key: "onde", label: "Onde o anúncio vai aparecer", value: placementLabel, step: 1 },
    { key: "necessario", label: "O que será necessário", value: needed.join(" "), step: 4 },
  ];

  const optionClass =
    "flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-left transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background";

  function renderField() {
    switch (step) {
      case 0:
        return (
          <div className="flex flex-col gap-4">
            <div className="space-y-2">
              <Label htmlFor={ids.niche}>Seu nicho, produto ou serviço</Label>
              <Input
                id={ids.niche}
                value={answers.niche}
                onChange={(event) => update("niche", event.target.value)}
                placeholder="Ex.: Clínica de estética, Loja de roupas"
                disabled={answers.nicheUnknown}
                maxLength={200}
                autoComplete="off"
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy}
              />
              <p id={ids.nicheExamples} className="text-xs text-muted-foreground">
                Exemplos: “Clínica de estética”, “Loja de roupas”.
              </p>
            </div>
            <label
              className={cn(
                optionClass,
                "items-center",
                answers.nicheUnknown ? "border-primary bg-primary-soft" : "border-border bg-card hover:border-primary/40",
              )}
            >
              <input
                type="checkbox"
                checked={answers.nicheUnknown}
                onChange={(event) => update("nicheUnknown", event.target.checked)}
                className="size-4 shrink-0 accent-[var(--primary)]"
              />
              <span className="text-sm font-medium">Não sei, me ajuda</span>
            </label>
          </div>
        );
      case 1:
        return (
          <fieldset aria-labelledby={ids.question} aria-describedby={describedBy} aria-invalid={Boolean(error)} className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">{questions[1].title}</legend>
            {objectives.map((option) => (
              <label
                key={option.id}
                className={cn(
                  optionClass,
                  answers.objective === option.id ? "border-primary bg-primary-soft" : "border-border bg-card hover:border-primary/40",
                )}
              >
                <input
                  type="radio"
                  name={ids.objective}
                  value={option.id}
                  checked={answers.objective === option.id}
                  onChange={() => update("objective", option.id)}
                  className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                />
                <span className="flex flex-col gap-1">
                  <span className="text-sm font-medium">{option.label}</span>
                  <span className="text-xs leading-relaxed text-muted-foreground">{option.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
        );
      case 2:
        return (
          <div className="space-y-2">
            <Label htmlFor={ids.city}>Cidade ou região</Label>
            <Input
              id={ids.city}
              value={answers.city}
              onChange={(event) => update("city", event.target.value)}
              placeholder="Ex.: Goiânia, GO"
              maxLength={120}
              autoComplete="off"
              aria-invalid={Boolean(error)}
              aria-describedby={describedBy}
            />
          </div>
        );
      case 3:
        return (
          <div className="flex flex-col gap-4">
            <div className="space-y-2">
              <Label htmlFor={ids.link}>Link do Instagram, página ou site (opcional)</Label>
              <Input
                id={ids.link}
                type="url"
                inputMode="url"
                value={answers.link}
                onChange={(event) => update("link", event.target.value)}
                placeholder="https://..."
                disabled={answers.noLink}
                maxLength={500}
                aria-describedby={describedBy}
              />
            </div>
            <label
              className={cn(
                optionClass,
                "items-center",
                answers.noLink ? "border-primary bg-primary-soft" : "border-border bg-card hover:border-primary/40",
              )}
            >
              <input
                type="checkbox"
                checked={answers.noLink}
                onChange={(event) => update("noLink", event.target.checked)}
                className="size-4 shrink-0 accent-[var(--primary)]"
              />
              <span className="text-sm font-medium">Não tenho Instagram, página ou site</span>
            </label>
          </div>
        );
      case 4:
        return (
          <fieldset aria-labelledby={ids.question} aria-describedby={describedBy} aria-invalid={Boolean(error)} className="grid gap-3">
            <legend className="sr-only">{questions[4].title}</legend>
            {videoOptions.map((option) => (
              <label
                key={option.id}
                className={cn(
                  optionClass,
                  answers.video === option.id ? "border-primary bg-primary-soft" : "border-border bg-card hover:border-primary/40",
                )}
              >
                <input
                  type="radio"
                  name={ids.video}
                  value={option.id}
                  checked={answers.video === option.id}
                  onChange={() => update("video", option.id)}
                  className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                />
                <span className="flex flex-col gap-1">
                  <span className="text-sm font-medium">{option.label}</span>
                  <span className="text-xs leading-relaxed text-muted-foreground">{option.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
        );
      case 5:
        return (
          <div className="flex flex-col gap-4">
            <div className="space-y-2">
              <Label htmlFor={ids.budget}>Valor aproximado por mês</Label>
              <Input
                id={ids.budget}
                value={answers.budget}
                onChange={(event) => update("budget", event.target.value)}
                placeholder="Escreva o valor que você tem em mente"
                disabled={answers.budgetUnknown}
                maxLength={60}
                autoComplete="off"
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy}
              />
            </div>
            <label
              className={cn(
                optionClass,
                "items-center",
                answers.budgetUnknown ? "border-primary bg-primary-soft" : "border-border bg-card hover:border-primary/40",
              )}
            >
              <input
                type="checkbox"
                checked={answers.budgetUnknown}
                onChange={(event) => update("budgetUnknown", event.target.checked)}
                className="size-4 shrink-0 accent-[var(--primary)]"
              />
              <span className="text-sm font-medium">Prefiro não informar agora</span>
            </label>
          </div>
        );
      default:
        return null;
    }
  }

  return (
    <Card className="atm-surface overflow-hidden">
      <motion.div
        key={`${view}-${step}`}
        initial={reducedMotion ? false : { opacity: 0, x: 24 * direction }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.2, 0.8, 0.2, 1] }}
      >
        {view === "questions" && (
        <>
          <CardHeader className="gap-4 border-b border-border/70 p-6 sm:p-8">
            <p className="flex items-center gap-2 text-xs font-semibold text-primary">
              <Sparkles aria-hidden className="size-4" />
              Campanha guiada pela IA
            </p>
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3 text-xs font-medium text-muted-foreground">
                <span>Pergunta {step + 1} de {TOTAL_STEPS}</span>
                {reviewing && <span className="text-primary">Revisando resposta</span>}
              </div>
              <div
                role="progressbar"
                aria-label="Progresso da campanha"
                aria-valuemin={1}
                aria-valuemax={TOTAL_STEPS}
                aria-valuenow={step + 1}
                aria-valuetext={`Pergunta ${step + 1} de ${TOTAL_STEPS}`}
                className="h-2 w-full overflow-hidden rounded-full bg-muted"
              >
                <div className="atm-brand-gradient h-full rounded-full transition-[width] duration-300" style={{ width: `${progress}%` }} />
              </div>
              <ol className="flex flex-wrap gap-2" aria-label="Etapas">
                {Array.from({ length: TOTAL_STEPS }, (_, index) => (
                  <li key={index}>
                    <span
                      aria-current={index === step ? "step" : undefined}
                      className={cn(
                        "flex size-7 items-center justify-center rounded-full border text-xs font-semibold",
                        index === step
                          ? "border-primary bg-primary text-primary-foreground"
                          : index < step
                            ? "border-success/40 bg-success-soft text-success"
                            : "border-border bg-card text-muted-foreground",
                      )}
                    >
                      <span aria-hidden>{index + 1}</span>
                      <span className="sr-only">Pergunta {index + 1} de {TOTAL_STEPS}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </CardHeader>
          <CardContent className="p-6 sm:p-8">
            <form onSubmit={handleContinue} noValidate className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <h2
                  id={ids.question}
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-xl font-semibold tracking-tight outline-none sm:text-2xl"
                >
                  {questions[step].title}
                </h2>
                <p id={ids.help} className="text-sm leading-relaxed text-muted-foreground">
                  {questions[step].help}
                </p>
              </div>

              {error && (
                <div id={ids.error}>
                  <Alert variant="destructive" role="alert" title="Falta pouco">
                    {error}
                  </Alert>
                </div>
              )}

              {renderField()}

              <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
                {step === 0 && !reviewing ? (
                  <Button variant="outline" asChild>
                    <Link href="/central" transitionTypes={["nav-back"]}>
                      <ArrowLeft aria-hidden />
                      Voltar
                    </Link>
                  </Button>
                ) : (
                  <Button type="button" variant="outline" onClick={goBack}>
                    <ArrowLeft aria-hidden />
                    Voltar
                  </Button>
                )}
                <Button type="submit">
                  Continuar
                  <ArrowRight aria-hidden />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Nada é publicado aqui e nenhum valor é cobrado nesta etapa.</p>
            </form>
          </CardContent>
        </>
      )}

      {view === "summary" && (
        <CardContent className="flex flex-col gap-6 p-6 sm:p-8">
          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-2 text-xs font-semibold text-primary">
              <Sparkles aria-hidden className="size-4" />
              Última etapa
            </p>
            <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold tracking-tight outline-none sm:text-2xl">
              Resumo da sua campanha
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Olha só o que você nos contou. Em linguagem simples, sem termos técnicos.
            </p>
          </div>

          <dl className="divide-y divide-border rounded-xl border border-border">
            {summaryRows.map((row) => (
              <div key={row.key} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                <div className="min-w-0">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{row.label}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-foreground">{row.value}</dd>
                </div>
                <Button type="button" variant="link" size="sm" className="self-start px-0" onClick={() => correct(row.step)}>
                  Corrigir
                  <span className="sr-only">{row.label}</span>
                </Button>
              </div>
            ))}
          </dl>

          <div className="rounded-xl border border-primary/25 bg-primary-soft p-5">
            <h3 className="text-base font-semibold">Está tudo certo?</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Se alguma coisa não estiver certa, use o botão “Corrigir” da linha correspondente.
            </p>
          </div>

          <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setError(null);
                setReviewing(true);
                setStep(TOTAL_STEPS - 1);
                setView("questions");
              }}
            >
              <ArrowLeft aria-hidden />
              Voltar
            </Button>
            <Button type="button" onClick={() => void savePlan()}>
              Montar campanha
              <ArrowRight aria-hidden />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Nada foi publicado e nenhum valor foi cobrado.</p>
        </CardContent>
      )}

      {view === "saved" && (
        <CardContent className="flex flex-col gap-6 p-6 sm:p-8">
          <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold tracking-tight outline-none sm:text-2xl">
            Resumo guardado para você continuar depois
          </h2>
          <Alert variant="success" role="status" title="Tudo certo até aqui">
            Suas respostas ficaram anotadas nesta tela. Volte quando quiser para seguir em frente.
          </Alert>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Nada foi publicado e nenhum valor foi cobrado. Na Central de Campanhas você encontra os próximos passos.
          </p>
          <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
            <Button variant="ghost" type="button" onClick={() => setView("summary")}>
              <ArrowLeft aria-hidden />
              Voltar ao resumo
            </Button>
            <Button asChild>
              <Link href="/campanha/revisar" transitionTypes={["nav-forward"]}>
                Ver montagem da campanha
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        </CardContent>
      )}
      </motion.div>
    </Card>
  );
}

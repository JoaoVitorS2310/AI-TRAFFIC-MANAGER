"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, Sparkles, X } from "lucide-react";
import { PLANS, PREMIUM_FEATURES, type PlanDefinition } from "@/lib/plans/catalog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PANEL_ID = "planos-disponiveis";

const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** "1 conta" / "5 contas" — o "(s)" some para quem lê. */
function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/** Lista curta e em português do que cada plano libera. Sem sigla, sem número inventado. */
function planLimits(plan: PlanDefinition) {
  const limits = plan.limits;
  return [
    `${plural(limits.maxAdAccounts, "conta de anúncios", "contas de anúncios")} · ${plural(
      limits.maxUsers,
      "pessoa na equipe",
      "pessoas na equipe",
    )}`,
    limits.maxAiRequestsPerMonth === null
      ? "Usos de IA sem limite mensal"
      : plural(limits.maxAiRequestsPerMonth, "uso de IA por mês", "usos de IA por mês"),
    limits.maxOptimizationExecutionsPerMonth === null
      ? "Ajustes de campanha sem limite mensal"
      : plural(
          limits.maxOptimizationExecutionsPerMonth,
          "ajuste de campanha por mês",
          "ajustes de campanha por mês",
        ),
    limits.maxReportsPerMonth === null
      ? "Relatórios sem limite mensal"
      : plural(limits.maxReportsPerMonth, "relatório por mês", "relatórios por mês"),
  ];
}

export function PlanPicker({
  currentPlan,
  canManage,
}: {
  currentPlan: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [cycle, setCycle] = useState<"monthly" | "annual">("monthly");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (scrollTimer.current !== null) window.clearTimeout(scrollTimer.current);
  }, []);

  // Fecha com Esc e devolve o foco para o botão que abriu o painel.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus({ preventScroll: true });
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  /**
   * Abre o painel e, quando o movimento termina, sobe a página só o necessário
   * para os planos ficarem visíveis. Sem isso o cliente abre algo que nasce
   * abaixo da dobra e parece que nada aconteceu.
   */
  function toggle() {
    const next = !open;
    setOpen(next);
    if (!next) return;
    scrollTimer.current = window.setTimeout(() => {
      const panel = panelRef.current;
      const trigger = triggerRef.current;
      if (!panel || !trigger) return;
      // Só rola se o fim dos planos ainda estiver fora da tela.
      if (panel.getBoundingClientRect().bottom <= window.innerHeight - 24) return;
      const header = document.querySelector("header");
      const offset = (header?.getBoundingClientRect().height ?? 64) + 16;
      const top = window.scrollY + trigger.getBoundingClientRect().top - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
    }, 380);
  }

  function choose(code: string) {
    const query = cycle === "annual" ? `?plano=${code}&ciclo=anual` : `?plano=${code}`;
    router.push(`/pagamento${query}`);
  }

  return (
    <div className="flex flex-col">
      <div>
        <Button
          ref={triggerRef}
          type="button"
          variant="outline"
          aria-expanded={open}
          aria-controls={PANEL_ID}
          onClick={toggle}
        >
          {open ? "Ocultar planos" : "Ver planos disponíveis"}
          <ChevronDown
            aria-hidden
            className={cn("transition-transform duration-300", open && "rotate-180")}
          />
        </Button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="planos"
            id={PANEL_ID}
            ref={panelRef}
            initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={
              reduced
                ? { duration: 0.01 }
                : {
                    height: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
                    opacity: { duration: 0.22, ease: "easeOut" },
                  }
            }
            className="overflow-hidden"
          >
            <div className="mt-5 rounded-2xl border border-border bg-surface-2/60 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-base font-semibold">Planos disponíveis</p>
                  <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted-foreground">
                    Compare os três planos e escolha o que cabe na sua operação. A troca só passa a valer
                    depois que o pagamento é confirmado.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    role="group"
                    aria-label="Forma de cobrança"
                    className="inline-flex rounded-full border border-border bg-card p-1"
                  >
                    {(
                      [
                        { value: "monthly", label: "Mensal" },
                        { value: "annual", label: "Anual" },
                      ] as const
                    ).map((option) => {
                      const active = cycle === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setCycle(option.value)}
                          className={cn(
                            "min-h-11 rounded-full px-4 text-sm font-medium transition-colors",
                            active
                              ? "bg-primary text-primary-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Fechar planos"
                    onClick={() => {
                      setOpen(false);
                      triggerRef.current?.focus({ preventScroll: true });
                    }}
                  >
                    <X aria-hidden />
                  </Button>
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {PLANS.map((plan, index) => {
                  const isCurrent = plan.code === currentPlan;
                  const isPremium = plan.code === "PREMIUM";
                  const price = cycle === "annual" ? plan.yearlyPriceLabel : plan.priceLabel;
                  return (
                    <motion.article
                      key={plan.code}
                      initial={reduced ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: reduced ? 0.01 : 0.34,
                        delay: reduced ? 0 : 0.08 + index * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className={cn(
                        "flex flex-col rounded-xl border bg-card p-5",
                        isCurrent ? "border-primary/70 shadow-[0_0_0_1px_var(--primary)]" : "border-border",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold leading-tight">{plan.name}</h3>
                        {isCurrent && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
                            <Check aria-hidden className="size-3" /> Seu plano
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {plan.description}
                      </p>

                      <p className="mt-4 text-2xl font-semibold tracking-[-0.02em] tabular-nums">
                        {price}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {cycle === "annual"
                          ? `12 meses · ${plan.annualDiscountPercent}% de desconto (${brl(
                              Math.round(plan.yearlyPriceCents / 12),
                            )} por mês)`
                          : `Ou ${plan.yearlyPriceLabel} no plano anual`}
                      </p>

                      <ul className="mt-4 flex flex-1 flex-col gap-2">
                        {planLimits(plan).map((line) => (
                          <li key={line} className="flex items-start gap-2 text-sm leading-relaxed">
                            <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
                            <span>{line}</span>
                          </li>
                        ))}
                        {isPremium && (
                          <li className="flex items-start gap-2 text-sm font-medium leading-relaxed text-primary">
                            <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0" />
                            <span>{PREMIUM_FEATURES[0].label}</span>
                          </li>
                        )}
                      </ul>

                      <div className="mt-5 flex min-h-11 items-center">
                        {isCurrent ? (
                          <p className="text-sm font-medium text-primary">Plano em uso nesta conta.</p>
                        ) : canManage ? (
                          <Button type="button" className="w-full" onClick={() => choose(plan.code)}>
                            Escolher {plan.name}
                            <ArrowRight aria-hidden />
                          </Button>
                        ) : (
                          <p className="text-sm leading-relaxed text-muted-foreground">
                            Só o responsável pela conta troca o plano.
                          </p>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </div>

              <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                Ao escolher, você confirma o pagamento na próxima tela. Nada é cobrado antes dessa
                confirmação e nenhum valor é estimado aqui.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

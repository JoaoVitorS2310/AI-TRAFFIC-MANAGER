"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock3, Film, ShieldCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { PremiumSurface } from "@/components/ui/premium";

type Plan = {
  objective: string;
  niche?: string;
  audience?: string;
  city: string;
  link: string;
  budget: string;
  placement?: string;
  placements?: string;
  needed: string[];
  video: string;
  destination: string;
  savedAt: string;
};

const STORAGE_KEY = "sharkflow.campaign.plan";

function dailyBudget(budget: string): string {
  const match = budget.replace(/\./g, "").match(/\d+(?:,\d+)?/);
  if (!match) return "Não informado";
  const monthly = Number(match[0].replace(",", "."));
  if (!Number.isFinite(monthly) || monthly <= 0) return "Não informado";
  const daily = monthly / 30;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(daily);
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-border/70 py-4 last:border-0 sm:flex-row sm:gap-6">
      <dt className="w-full shrink-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:w-56">{label}</dt>
      <dd className="text-sm leading-relaxed">{value}</dd>
    </div>
  );
}

export function CampaignReview() {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      setPlan(raw ? (JSON.parse(raw) as Plan) : null);
    } catch {
      setPlan(null);
    } finally {
      setLoading(false);
    }
  }, []);

  if (loading) return <Skeleton className="h-96 w-full rounded-2xl" aria-busy="true" />;

  if (!plan) {
    return (
      <EmptyState
        icon={Clock3}
        title="Sua montagem ainda não foi guardada"
        description="Responda às seis perguntas e cheque o resumo para ver a campanha montada aqui."
        action={<Button asChild><Link href="/campanha/nova">Criar campanha com a IA <ArrowRight aria-hidden /></Link></Button>}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Alert variant="info" title="Antes de publicar">
        Esta é uma montagem local. A publicação na Meta acontece pausada por padrão e só depois que você conectar a conta de anúncios e confirmar. Nada foi enviado à Meta até agora.
      </Alert>

      <PremiumSurface aria-label="Revisão da campanha" className="scroll-mt-24">
        <h2 id="review-title" className="text-xl font-semibold tracking-tight">Confira tudo antes de seguir</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Se algo estiver errado, volte nas perguntas e corrija só aquele ponto.
        </p>
        <dl className="mt-6">
          <Row label="Objetivo" value={plan.objective} />
          <Row label="Público" value={plan.niche ?? plan.audience ?? "Não informado"} />
          <Row label="Cidade ou região" value={plan.city} />
          <Row label="Onde aparece" value={plan.placements ?? plan.placement ?? "Não informado"} />
          <Row label="Destino do anúncio" value={plan.destination} />
          <Row label="Orçamento por mês" value={plan.budget} />
          <Row label="Orçamento por dia" value={`${dailyBudget(plan.budget)} (mensal ÷ 30)`} />
          <Row label="Vídeo" value={plan.video} />
          <Row label="O que será necessário" value={plan.needed.join(" ")} />
        </dl>
        <p className="mt-4 text-sm text-muted-foreground">
          Guardado em {new Date(plan.savedAt).toLocaleString("pt-BR")}.
        </p>
        <div className="mt-6 flex flex-wrap gap-3 border-t border-border pt-6">
          <Button asChild variant="outline">
            <Link href="/campanha/nova"><ArrowRight aria-hidden className="rotate-180" /> Corrigir respostas</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/campanha/criativo"><Film aria-hidden /> Ver roteiro do criativo</Link>
          </Button>
          <Button asChild>
            <Link href="/campanha/publicar"><ShieldCheck aria-hidden /> Revisar e publicar</Link>
          </Button>
          <Button asChild>
            <Link href="/conta/meta"><ShieldCheck aria-hidden /> Conectar a Meta para publicar</Link>
          </Button>
        </div>
      </PremiumSurface>

      <section aria-labelledby="next-title" className="ctrl-card p-6 sm:p-8">
        <h2 id="next-title" className="text-lg font-semibold">Próximos passos</h2>
        <ol className="mt-4 flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
          <li className="flex gap-3"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" /> Roteiro de criativo aprovado por você.</li>
          <li className="flex gap-3"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" /> Conta Meta conectada e permissões concedidas.</li>
          <li className="flex gap-3"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" /> Revisão final e publicação pausada.</li>
          <li className="flex gap-3"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" /> Ativação só após sua confirmação.</li>
        </ol>
        <p className="mt-5 text-xs text-muted-foreground">
          A publicação e a ativação dependem da conexão com a Meta Marketing API e ainda não estão disponíveis sem as credenciais configuradas.
        </p>
      </section>
    </div>
  );
}

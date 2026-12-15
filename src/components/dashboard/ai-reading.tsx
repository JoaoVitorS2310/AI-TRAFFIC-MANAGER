import Link from "next/link";
import { formatCents, formatDate, formatNumber, formatPercent } from "@/lib/format";

export type ReadingInsight = {
  title: string;
  description: string;
  evidenceJson: unknown;
  createdAt: Date;
};

const evidenceLabels: Record<string, string> = {
  campaignName: "Campanha",
  cplCents: "Custo por conversa",
  medianCplCents: "Mediana",
  overallCplCents: "Mediana geral",
  bestCplCents: "Melhor custo",
  worstCplCents: "Pior custo",
  ratio: "Relação",
  leads: "Conversas",
  spendCents: "Investimento",
  ctr: "CTR",
  medianCtr: "Mediana do CTR",
  clicks: "Cliques",
  impressions: "Impressões",
  location: "Local",
  bestAd: "Melhor anúncio",
  worstAd: "Pior anúncio",
};

/** Transforma a evidência gravada no insight em chips curtos e legíveis. */
function evidenceChips(evidence: unknown): string[] {
  if (!evidence || typeof evidence !== "object") return [];
  return Object.entries(evidence as Record<string, unknown>)
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .slice(0, 4)
    .map(([key, value]) => {
      const label =
        evidenceLabels[key] ??
        key
          .replace(/([a-z])([A-Z])/g, "$1 $2")
          .replace(/_/g, " ")
          .toLowerCase();
      if (key.endsWith("Cents") && typeof value === "number") {
        return `${label}: ${formatCents(value)}`;
      }
      if ((key === "ctr" || key === "medianCtr") && typeof value === "number") {
        return `${label}: ${formatPercent(value)}`;
      }
      if (typeof value === "number") return `${label}: ${formatNumber(value)}`;
      return `${label}: ${String(value)}`;
    });
}

const quietLink =
  "inline-flex min-h-11 items-center rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/**
 * Um único insight em destaque, com fio íris. Sem insight, explica com
 * honestidade por que a IA ainda não tem o que ler.
 */
export function AiReading({
  insight,
  metaConnected,
}: {
  insight: ReadingInsight | null;
  metaConnected: boolean;
}) {
  const chips = insight ? evidenceChips(insight.evidenceJson) : [];

  return (
    <section aria-labelledby="ia-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="ia-title" className="text-xl font-semibold tracking-[-0.01em]">
          Leitura da IA
        </h2>
        {insight && (
          <p className="text-[0.875rem] text-muted-foreground">{formatDate(insight.createdAt)}</p>
        )}
      </div>

      {insight ? (
        <article className="rounded-r-lg border-l-2 border-[var(--ai)] bg-[var(--ai-soft)] px-6 py-6 sm:px-7">
          <h3 className="max-w-[62ch] text-lg font-semibold leading-snug text-balance">
            {insight.title}
          </h3>
          <p className="mt-2 max-w-[64ch] text-base leading-relaxed text-muted-foreground">
            {insight.description}
          </p>
          {chips.length > 0 && (
            <ul aria-label="Evidências usadas nesta leitura" className="mt-4 flex flex-wrap gap-2">
              {chips.map((chip) => (
                <li
                  key={chip}
                  className="max-w-full break-words rounded-full border border-border bg-card px-3 py-1 text-[0.875rem] leading-snug text-muted-foreground"
                >
                  {chip}
                </li>
              ))}
            </ul>
          )}
          <Link href="/ai" className={`${quietLink} mt-5 text-[var(--ai-text)]`}>
            Ver todos os insights
          </Link>
        </article>
      ) : (
        <div className="rounded-r-lg border-l-2 border-border bg-card px-6 py-6 sm:px-7">
          <p className="max-w-[64ch] text-base leading-relaxed text-muted-foreground">
            A IA lê o investimento, os leads e o custo por lead da sua conta Meta. Enquanto não
            houver métricas reais no período, não há o que interpretar, e nada aqui é estimado.
          </p>
          <Link
            href={metaConnected ? "/ai" : "/conta/meta"}
            className={`${quietLink} mt-4 text-primary`}
          >
            {metaConnected ? "Abrir a área de insights" : "Conectar conta Meta"}
          </Link>
        </div>
      )}
    </section>
  );
}

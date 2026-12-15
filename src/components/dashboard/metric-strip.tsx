import Link from "next/link";
import type { AnalyticsContext } from "@/server/services/metrics";
import { MetricValue, type MetricValueKind } from "./metric-value";

const dayMonth = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

function shortDay(iso: string) {
  return dayMonth.format(new Date(`${iso}T12:00:00`));
}

type StripMetric = {
  label: string;
  kind: MetricValueKind;
  /** Centavos quando kind="currency"; contagem quando kind="count". */
  value: number | null;
  origin: string;
};

/**
 * "Seu resultado": uma superfície só, com três métricas separadas por fio
 * vertical. Números só existem quando vêm da Meta; o resto é "—".
 */
export function MetricStrip({ analytics }: { analytics: AnalyticsContext }) {
  const isReal = analytics.source === "meta";
  const period = `${shortDay(analytics.period.start)} a ${shortDay(analytics.period.end)}`;
  const noData = "Sem dados no período";

  const metrics: StripMetric[] = [
    {
      label: "Investimento",
      kind: "currency",
      value: isReal ? analytics.totals.spendCents : null,
      origin: isReal ? `Meta Ads, ${period}` : noData,
    },
    {
      label: "Conversas iniciadas",
      kind: "count",
      value: isReal ? analytics.totals.leads : null,
      origin: isReal ? `Meta Ads, ${period}` : noData,
    },
    {
      label: "Custo por conversa",
      kind: "currency",
      // Sem leads, o custo por lead não existe: mostrar zero seria inventar.
      value: isReal && analytics.totals.leads > 0 ? analytics.totals.cplCents : null,
      origin:
        isReal && analytics.totals.leads === 0
          ? "Sem leads no período"
          : isReal
            ? `Meta Ads, ${period}`
            : noData,
    },
  ];

  return (
    <section aria-labelledby="resultado-title" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="resultado-title" className="text-xl font-semibold tracking-[-0.01em]">
          Seu resultado
        </h2>
        <p className="text-[0.875rem] text-muted-foreground">
          {isReal ? `Conta Meta, ${period}` : `Período de ${period}`}
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <dl className="grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
          {metrics.map((metric) => (
            <div key={metric.label} className="min-w-0 px-5 py-5 sm:py-6 xl:px-8 xl:py-7">
              <dt className="text-sm text-muted-foreground">{metric.label}</dt>
              <dd className="mt-2.5">
                <span className="block text-[1.75rem] font-semibold leading-none tracking-[-0.02em] text-foreground md:text-[1.5rem] xl:text-[1.75rem]">
                  <MetricValue value={metric.value} kind={metric.kind} />
                </span>
                <span className="mt-2 block text-[0.875rem] leading-snug text-muted-foreground">
                  {metric.origin}
                </span>
              </dd>
            </div>
          ))}
        </dl>

        {!isReal && (
          <div className="flex flex-col gap-2 border-t border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p className="text-[0.875rem] text-muted-foreground">
              Aguardando dados da conta Meta.
            </p>
            <Link
              href="/conta/meta"
              className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Conectar conta Meta
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

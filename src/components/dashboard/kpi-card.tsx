import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

function Sparkline({ values, good }: { values: number[]; good: boolean }) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100;
      const y = 30 - ((value - min) / (max - min || 1)) * 24;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-8 w-24" aria-hidden>
      <polyline
        className="dash-chart-line"
        points={points}
        fill="none"
        stroke={good ? "var(--success)" : "var(--destructive)"}
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function KpiCard({
  label,
  value,
  variationPct,
  hint,
  lowerIsBetter,
  icon: Icon,
  sparkline,
  index = 0,
}: {
  label: string;
  value: string;
  variationPct?: number;
  hint?: string;
  lowerIsBetter?: boolean;
  icon: LucideIcon;
  sparkline?: number[];
  index?: number;
}) {
  const good = variationPct === undefined ? null : lowerIsBetter ? variationPct < 0 : variationPct > 0;
  const TrendIcon = variationPct !== undefined && variationPct < 0 ? ArrowDownRight : ArrowUpRight;

  return (
    <Card className="dash-kpi p-5 transition-shadow duration-200 hover:shadow-md" style={{ "--dash-index": index } as React.CSSProperties}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex size-9 items-center justify-center rounded-sm bg-primary-soft text-primary">
          <Icon aria-hidden className="size-4" />
        </div>
        {sparkline && <Sparkline values={sparkline} good={good !== false} />}
      </div>
      <p className="mt-5 text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      <div className="mt-3 flex min-h-6 items-center gap-2 text-xs">
        {variationPct !== undefined && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium",
              good ? "bg-success-soft text-success" : "bg-destructive/10 text-destructive",
            )}
          >
            <TrendIcon aria-hidden className="size-3" />
            {Math.abs(variationPct).toFixed(1).replace(".", ",")}%
          </span>
        )}
        {hint && <span className="truncate text-muted-foreground">{hint}</span>}
      </div>
    </Card>
  );
}

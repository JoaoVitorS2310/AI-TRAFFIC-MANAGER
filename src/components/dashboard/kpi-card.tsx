import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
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
  const last = points.split(" ").at(-1)?.split(",").map(Number) ?? [100, 15];
  const color = good ? "var(--success)" : "var(--destructive)";
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-9 w-28" aria-hidden>
      <polygon points={`0,32 ${points} 100,32`} fill={color} opacity={0.08} />
      <polyline
        className="dash-chart-line"
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={last[0]} cy={last[1]} r="1.8" fill={color} vectorEffect="non-scaling-stroke" />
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
  const TrendIcon = variationPct === undefined ? Minus : variationPct < 0 ? ArrowDownRight : ArrowUpRight;

  return (
    <Card
      className="dash-kpi atm-surface atm-lift group relative overflow-hidden p-5"
      style={{ "--dash-index": index } as React.CSSProperties}
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm transition-transform duration-200 group-hover:scale-105">
            <Icon aria-hidden className="size-[18px]" />
          </span>
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
        </div>
        {sparkline && <Sparkline values={sparkline} good={good !== false} />}
      </div>
      <p className="atm-count-in mt-3 text-[1.75rem] font-semibold leading-none tracking-[-0.035em] tabular-nums">
        {value}
      </p>
      <div className="mt-4 flex min-h-6 items-center gap-2 border-t border-border/70 pt-3 text-xs">
        {variationPct !== undefined && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-1 font-semibold tabular-nums",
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

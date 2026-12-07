import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type KpiCardProps = {
  label: string;
  value: string;
  variationPct?: number;
  hint?: string;
  /** CPL menor é melhor; investimento maior nem sempre é. */
  lowerIsBetter?: boolean;
};

export function KpiCard({ label, value, variationPct, hint, lowerIsBetter }: KpiCardProps) {
  const good = variationPct === undefined ? null : lowerIsBetter ? variationPct < 0 : variationPct > 0;
  const Icon = variationPct !== undefined && variationPct < 0 ? ArrowDownRight : ArrowUpRight;

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      <div className="mt-3 flex items-center gap-2 text-xs">
        {variationPct !== undefined && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium",
              good ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive",
            )}
          >
            <Icon className="size-3" />
            {Math.abs(variationPct).toFixed(1).replace(".", ",")}%
          </span>
        )}
        {hint && <span className="text-muted-foreground">{hint}</span>}
      </div>
    </div>
  );
}

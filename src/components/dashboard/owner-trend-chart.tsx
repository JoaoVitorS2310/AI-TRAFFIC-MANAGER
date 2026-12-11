"use client";

import { useRef } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCents, formatNumber } from "@/lib/format";
import type { DailyPoint } from "@/lib/demo/dashboard";

type TipProps = {
  active?: boolean;
  label?: string;
  payload?: Array<{ payload: DailyPoint }>;
};

function HumanTooltip({ active, label, payload }: TipProps) {
  if (!active || !payload?.length) return null;
  const day = payload[0]?.payload;
  if (!day) return null;

  return (
    <div className="rounded-xl border border-border bg-popover px-4 py-3 text-sm shadow-[var(--atm-shadow-md)]">
      <p className="font-semibold text-popover-foreground">{label}</p>
      <p className="mt-1 text-muted-foreground">
        Neste dia: <strong className="text-foreground">{formatCents(day.spendCents)}</strong> em anúncios,{" "}
        <strong className="text-foreground">{formatNumber(day.leads)}</strong> conversas.
      </p>
    </div>
  );
}

/** Gráfico único do resumo: investimento e conversas por dia, sem jargão. */
export function OwnerTrendChart({ data }: { data: DailyPoint[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduced = useReducedMotion();

  const spends = data.map((day) => day.spendCents);
  const leads = data.map((day) => day.leads);
  const summary = data.length
    ? `No período, o investimento diário ficou entre ${formatCents(Math.min(...spends))} e ${formatCents(Math.max(...spends))}. As conversas diárias ficaram entre ${formatNumber(Math.min(...leads))} e ${formatNumber(Math.max(...leads))}.`
    : "Não há dados diários neste período.";

  return (
    <div ref={ref}>
      <p id="owner-trend-summary" className="sr-only">
        {summary}
      </p>
      <div
        role="img"
        aria-label="Gráfico de investimento e conversas por dia"
        aria-describedby="owner-trend-summary"
        className="h-72 w-full sm:h-80"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="owner-spend-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.26} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="3 4" />
            <XAxis
              dataKey="label"
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              interval={Math.max(0, Math.floor(data.length / 6) - 1)}
            />
            <YAxis
              yAxisId="spend"
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              tickFormatter={(value: number) => formatCents(value)}
              tickLine={false}
              axisLine={false}
              width={72}
            />
            <YAxis
              yAxisId="leads"
              orientation="right"
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={28}
            />
            <Tooltip content={<HumanTooltip />} cursor={{ stroke: "var(--border-strong)", strokeDasharray: "3 3" }} />
            <Area
              yAxisId="spend"
              type="monotone"
              dataKey="spendCents"
              name="Investimento"
              stroke="var(--primary)"
              fill="url(#owner-spend-gradient)"
              strokeWidth={2}
              isAnimationActive={!reduced && inView}
              animationDuration={700}
            />
            <Line
              yAxisId="leads"
              type="monotone"
              dataKey="leads"
              name="Conversas"
              stroke="var(--success)"
              strokeWidth={2}
              dot={false}
              isAnimationActive={!reduced && inView}
              animationDuration={700}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap gap-5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-2 rounded-full bg-primary" /> Investimento
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-2 rounded-full bg-success" /> Conversas
        </span>
      </div>
    </div>
  );
}

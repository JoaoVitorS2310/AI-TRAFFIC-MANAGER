"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCents, formatNumber } from "@/lib/format";
import type { DailyPoint } from "@/lib/demo/dashboard";

export function TrendChart({ data }: { data: DailyPoint[] }) {
  return (
    <div className="h-72 w-full" role="img" aria-label="Gráfico de investimento e leads dos últimos 30 dias">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="atm-spend-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="3 4" />
          <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} interval={4} />
          <YAxis yAxisId="left" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} tickLine={false} axisLine={false} />
          <YAxis yAxisId="right" orientation="right" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} width={28} />
          <Tooltip
            cursor={{ stroke: "var(--border-strong)", strokeDasharray: "3 3" }}
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: "var(--atm-radius-md)",
              color: "var(--foreground)",
              boxShadow: "var(--atm-shadow-md)",
              fontSize: 12,
            }}
            labelStyle={{ color: "var(--foreground)", fontWeight: 600 }}
            itemStyle={{ color: "var(--foreground)", fontWeight: 600 }}
            formatter={(value, name) => {
              const numeric = Number(value);
              return [name === "Investimento" ? formatCents(numeric) : formatNumber(numeric), name];
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} iconType="circle" iconSize={8} />
          <Area yAxisId="left" type="monotone" dataKey="spendCents" name="Investimento" stroke="var(--primary)" fill="url(#atm-spend-gradient)" strokeWidth={2} />
          <Line yAxisId="right" type="monotone" dataKey="leads" name="Leads" stroke="var(--success)" strokeWidth={2} dot={false} className="dash-chart-line" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

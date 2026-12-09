"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNumber } from "@/lib/format";
import type { DemoGeo } from "@/lib/demo/dashboard";

const colors = ["var(--primary)", "var(--primary)", "var(--success)", "var(--warning)"];

export function GeoChart({ data }: { data: DemoGeo[] }) {
  return (
    <div className="h-64 w-full" role="img" aria-label="Distribuição de leads por localização">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
          <CartesianGrid stroke="var(--border)" horizontal={false} strokeDasharray="3 4" />
          <XAxis type="number" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="location" width={130} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} />
          <Tooltip
            cursor={{ fill: "transparent" }}
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border-strong)",
              borderRadius: "var(--atm-radius-md)",
              color: "var(--foreground)",
              boxShadow: "var(--atm-shadow-md)",
              fontSize: 12,
            }}
            labelStyle={{ color: "var(--foreground)", fontWeight: 600 }}
            itemStyle={{ color: "var(--foreground)", fontWeight: 600 }}
            formatter={(value) => [formatNumber(Number(value)), "Leads"]}
          />
          <Bar dataKey="leads" radius={[0, 6, 6, 0]}>
            {data.map((entry, index) => (
              <Cell key={entry.location} fill={colors[index % colors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

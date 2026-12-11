"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { formatCents, formatNumber, formatPercent } from "@/lib/format";
import { StatusPill } from "@/components/ui/status-pill";
import { Term } from "@/components/dashboard/plain-language";
import { cn } from "@/lib/utils";
import type { DemoCampaign } from "@/lib/demo/dashboard";

type Key = "name" | "spendCents" | "leads" | "cplCents" | "ctr";

export function CampaignsTable({ campaigns }: { campaigns: DemoCampaign[] }) {
  const [sort, setSort] = useState<{ key: Key; desc: boolean }>({ key: "spendCents", desc: true });

  const rows = useMemo(
    () =>
      [...campaigns].sort((a, b) => {
        const av = a[sort.key];
        const bv = b[sort.key];
        const result = typeof av === "string" ? av.localeCompare(String(bv)) : Number(av) - Number(bv);
        return sort.desc ? -result : result;
      }),
    [campaigns, sort],
  );

  const maxCpl = Math.max(...campaigns.map((campaign) => campaign.cplCents), 1);

  function toggle(key: Key) {
    setSort((current) => ({ key, desc: current.key === key ? !current.desc : true }));
  }

  function Header({
    label,
    sortKey,
    align = "left",
    sortLabel,
  }: {
    label: ReactNode;
    sortKey: Key;
    align?: "left" | "right";
    sortLabel: string;
  }) {
    const active = sort.key === sortKey;
    const Icon = active ? (sort.desc ? ArrowDown : ArrowUp) : ArrowUpDown;
    return (
      <th scope="col" className={cn("px-5 py-3 font-medium", align === "right" && "text-right")} aria-sort={active ? (sort.desc ? "descending" : "ascending") : "none"}>
        <button
          type="button"
          onClick={() => toggle(sortKey)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-xs px-1 py-0.5 transition-colors hover:-translate-y-px ",
            active && "text-primary",
            align === "right" && "flex-row-reverse",
          )}
          aria-label={`Ordenar por ${sortLabel}`}
        >
          {label} <Icon aria-hidden className="size-3" />
        </button>
      </th>
    );
  }

  return (
    <div className="overflow-auto rounded-xl border border-border bg-card shadow-sm">
      <table className="w-full min-w-[780px] text-sm">
        <thead className="sticky top-0 z-10 border-b border-border bg-muted/95 text-xs uppercase tracking-wide text-muted-foreground backdrop-blur">
          <tr>
            <Header label="Campanha" sortKey="name" sortLabel="nome da campanha" />
            <th scope="col" className="px-5 py-3 font-medium">Status</th>
            <Header label={<Term term="investimento">Investimento</Term>} sortKey="spendCents" sortLabel="investimento" align="right" />
            <Header label={<Term term="leads">Leads</Term>} sortKey="leads" sortLabel="quantidade de conversas" align="right" />
            <Header label={<Term term="CPL">CPL</Term>} sortKey="cplCents" sortLabel="custo por conversa" align="right" />
            <th scope="col" className="px-5 py-3 font-medium">Eficiência</th>
            <Header label={<Term term="CTR">CTR</Term>} sortKey="ctr" sortLabel="taxa de cliques" align="right" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((campaign) => (
            <tr key={campaign.id} className="group transition-colors hover:-translate-y-px/40">
              <th scope="row" className="px-5 py-3 text-left font-medium">
                <span className="flex items-center gap-3">
                  <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary-soft text-[11px] font-bold text-primary">
                    {campaign.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="truncate" title={campaign.name}>{campaign.name}</span>
                </span>
              </th>
              <td className="px-5 py-3">
                <StatusPill label={campaign.status === "ACTIVE" ? "Ativa" : "Pausada"} tone={campaign.status === "ACTIVE" ? "success" : "neutral"} />
              </td>
              <td className="px-5 py-3 text-right tabular-nums">{formatCents(campaign.spendCents)}</td>
              <td className="px-5 py-3 text-right tabular-nums">{formatNumber(campaign.leads)}</td>
              <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatCents(campaign.cplCents)}</td>
              <td className="px-5 py-3">
                <span className="block h-1.5 w-full min-w-24 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-primary transition-[width] duration-300"
                    style={{ width: `${Math.max(8, (campaign.cplCents / maxCpl) * 100)}%` }}
                  />
                </span>
              </td>
              <td className="px-5 py-3 text-right tabular-nums">{formatPercent(campaign.ctr)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

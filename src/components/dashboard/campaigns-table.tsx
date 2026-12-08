"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { formatCents, formatNumber, formatPercent } from "@/lib/format";
import { StatusPill } from "@/components/ui/status-pill";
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

  function toggle(key: Key) {
    setSort((current) => ({ key, desc: current.key === key ? !current.desc : true }));
  }

  function Header({ label, sortKey, align = "left" }: { label: string; sortKey: Key; align?: "left" | "right" }) {
    const active = sort.key === sortKey;
    const Icon = active ? (sort.desc ? ArrowDown : ArrowUp) : ArrowUpDown;
    return (
      <th scope="col" className={cn("px-5 py-3 font-medium", align === "right" && "text-right")} aria-sort={active ? (sort.desc ? "descending" : "ascending") : "none"}>
        <button
          type="button"
          onClick={() => toggle(sortKey)}
          className={cn("inline-flex items-center gap-1.5 transition-colors hover:text-foreground", align === "right" && "flex-row-reverse")}
          aria-label={`Ordenar por ${label}`}
        >
          {label} <Icon aria-hidden className="size-3" />
        </button>
      </th>
    );
  }

  return (
    <div className="overflow-auto rounded-lg border border-border bg-card shadow-sm">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="sticky top-0 z-10 border-b border-border bg-muted/95 text-xs uppercase tracking-wide text-muted-foreground backdrop-blur">
          <tr>
            <Header label="Campanha" sortKey="name" />
            <th scope="col" className="px-5 py-3 font-medium">Status</th>
            <Header label="Investimento" sortKey="spendCents" align="right" />
            <Header label="Leads" sortKey="leads" align="right" />
            <Header label="CPL" sortKey="cplCents" align="right" />
            <Header label="CTR" sortKey="ctr" align="right" />
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((campaign) => (
            <tr key={campaign.id} className="atm-stagger transition-colors hover:bg-accent/40">
              <th scope="row" className="px-5 py-3 text-left font-medium">{campaign.name}</th>
              <td className="px-5 py-3">
                <StatusPill label={campaign.status === "ACTIVE" ? "Ativa" : "Pausada"} tone={campaign.status === "ACTIVE" ? "success" : "neutral"} />
              </td>
              <td className="px-5 py-3 text-right tabular-nums">{formatCents(campaign.spendCents)}</td>
              <td className="px-5 py-3 text-right tabular-nums">{formatNumber(campaign.leads)}</td>
              <td className="px-5 py-3 text-right font-medium tabular-nums">{formatCents(campaign.cplCents)}</td>
              <td className="px-5 py-3 text-right tabular-nums">{formatPercent(campaign.ctr)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

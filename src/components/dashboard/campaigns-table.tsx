import { cn } from "@/lib/utils";
import { formatCents, formatNumber, formatPercent } from "@/lib/format";
import type { DemoCampaign } from "@/lib/demo/dashboard";

export function CampaignsTable({ campaigns }: { campaigns: DemoCampaign[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-5 py-3 font-medium">Campanha</th>
            <th className="px-5 py-3 font-medium">Status</th>
            <th className="px-5 py-3 text-right font-medium">Investimento</th>
            <th className="px-5 py-3 text-right font-medium">Leads</th>
            <th className="px-5 py-3 text-right font-medium">CPL</th>
            <th className="px-5 py-3 text-right font-medium">CTR</th>
            <th className="px-5 py-3 text-right font-medium">Variação</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {campaigns.map((campaign) => (
            <tr key={campaign.id} className="transition-colors hover:bg-accent/40">
              <td className="px-5 py-3 font-medium">{campaign.name}</td>
              <td className="px-5 py-3">
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-medium",
                    campaign.status === "ACTIVE"
                      ? "bg-success/10 text-success"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {campaign.status === "ACTIVE" ? "Ativa" : "Pausada"}
                </span>
              </td>
              <td className="px-5 py-3 text-right tabular-nums">{formatCents(campaign.spendCents)}</td>
              <td className="px-5 py-3 text-right tabular-nums">{formatNumber(campaign.leads)}</td>
              <td className="px-5 py-3 text-right tabular-nums">{formatCents(campaign.cplCents)}</td>
              <td className="px-5 py-3 text-right tabular-nums">{formatPercent(campaign.ctr)}</td>
              <td
                className={cn(
                  "px-5 py-3 text-right tabular-nums",
                  campaign.variationPct >= 0 ? "text-success" : "text-destructive",
                )}
              >
                {campaign.variationPct >= 0 ? "+" : ""}
                {campaign.variationPct.toFixed(1).replace(".", ",")}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

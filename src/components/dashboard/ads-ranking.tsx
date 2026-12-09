import { ArrowDown, ArrowUp } from "lucide-react";
import { formatCents, formatNumber } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/status-pill";
import type { DemoAd } from "@/lib/demo/dashboard";

function RankingCard({ title, ads, best }: { title: string; ads: DemoAd[]; best: boolean }) {
  const Icon = best ? ArrowUp : ArrowDown;
  const max = Math.max(...ads.map((ad) => ad.cplCents), 1);
  return (
    <Card className="atm-surface atm-lift relative overflow-hidden p-5">
      <span aria-hidden className={`absolute inset-x-0 top-0 h-0.5 ${best ? "bg-success" : "bg-destructive"}`} />
      <div className="flex items-center gap-3">
        <span className={`flex size-9 items-center justify-center rounded-lg ${best ? "bg-success-soft text-success" : "bg-destructive/10 text-destructive"}`}>
          <Icon aria-hidden className="size-4" />
        </span>
        <div>
          <h3 className="font-semibold leading-tight">{title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">Ordenado por custo por lead</p>
        </div>
      </div>
      <ul className="mt-5 space-y-4">
        {ads.map((ad, index) => (
          <li key={ad.id} className="group flex items-start justify-between gap-4 border-b border-border/70 pb-4 last:border-0 last:pb-0">
            <div className="flex min-w-0 gap-3">
              <span aria-hidden className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-border text-[11px] font-semibold tabular-nums text-muted-foreground">
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium" title={ad.name}>{ad.name}</p>
                <p className="truncate text-xs text-muted-foreground" title={ad.campaignName}>{ad.campaignName}</p>
                <div className="mt-2"><StatusPill label={ad.status === "ACTIVE" ? "Ativo" : "Pausado"} tone={ad.status === "ACTIVE" ? "success" : "neutral"} /></div>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-semibold tabular-nums">{formatCents(ad.cplCents)}</p>
              <p className="text-xs text-muted-foreground">CPL · {formatNumber(ad.leads)} leads</p>
              <span className="mt-2 block h-1 w-24 overflow-hidden rounded-full bg-muted">
                <span
                  className={`block h-full rounded-full ${best ? "bg-success" : "bg-destructive"}`}
                  style={{ width: `${Math.max(10, (ad.cplCents / max) * 100)}%` }}
                />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function AdsRanking({ ads }: { ads: DemoAd[] }) {
  const sorted = [...ads].sort((a, b) => a.cplCents - b.cplCents);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <RankingCard title="Melhores anúncios (menor CPL)" ads={sorted.slice(0, 3)} best />
      <RankingCard title="Anúncios que precisam de atenção" ads={sorted.slice(-3).reverse()} best={false} />
    </div>
  );
}

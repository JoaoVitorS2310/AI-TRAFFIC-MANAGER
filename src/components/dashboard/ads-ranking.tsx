import { ArrowDown, ArrowUp } from "lucide-react";
import { formatCents, formatNumber } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/status-pill";
import type { DemoAd } from "@/lib/demo/dashboard";

function RankingCard({ title, ads, best }: { title: string; ads: DemoAd[]; best: boolean }) {
  const Icon = best ? ArrowUp : ArrowDown;
  return (
    <Card className="p-5 transition-shadow duration-200 hover:shadow-md">
      <div className="flex items-center gap-2">
        <span className={best ? "text-success" : "text-destructive"}>
          <Icon aria-hidden className="size-4" />
        </span>
        <h3 className="font-semibold">{title}</h3>
      </div>
      <ul className="mt-4 space-y-3">
        {ads.map((ad) => (
          <li key={ad.id} className="flex items-start justify-between gap-3 border-b border-border pb-3 last:border-0 last:pb-0">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium" title={ad.name}>{ad.name}</p>
              <p className="truncate text-xs text-muted-foreground" title={ad.campaignName}>{ad.campaignName}</p>
              <div className="mt-1"><StatusPill label={ad.status === "ACTIVE" ? "Ativo" : "Pausado"} tone={ad.status === "ACTIVE" ? "success" : "neutral"} /></div>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-semibold tabular-nums">{formatCents(ad.cplCents)}</p>
              <p className="text-xs text-muted-foreground">CPL · {formatNumber(ad.leads)} leads</p>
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

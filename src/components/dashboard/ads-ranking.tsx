import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCents } from "@/lib/format";
import type { DemoAd } from "@/lib/demo/dashboard";

function RankingCard({
  title,
  ads,
  best,
}: {
  title: string;
  ads: DemoAd[];
  best: boolean;
}) {
  const Icon = best ? ArrowUp : ArrowDown;
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <Icon className={cn("size-4", best ? "text-success" : "text-destructive")} />
        <h3 className="font-semibold">{title}</h3>
      </div>
      <ul className="mt-4 space-y-3">
        {ads.map((ad) => (
          <li key={ad.id} className="flex items-start justify-between gap-3 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium">{ad.name}</p>
              <p className="truncate text-xs text-muted-foreground">{ad.campaignName}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-semibold tabular-nums">{formatCents(ad.cplCents)}</p>
              <p className="text-xs text-muted-foreground">CPL · {ad.leads} leads</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AdsRanking({ ads }: { ads: DemoAd[] }) {
  const sorted = [...ads].sort((a, b) => a.cplCents - b.cplCents);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <RankingCard title="Melhores anúncios (menor CPL)" ads={sorted.slice(0, 3)} best />
      <RankingCard
        title="Anúncios que precisam de atenção"
        ads={sorted.slice(-3).reverse()}
        best={false}
      />
    </div>
  );
}

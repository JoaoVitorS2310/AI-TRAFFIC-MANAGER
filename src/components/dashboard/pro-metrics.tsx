"use client";

import { useId } from "react";
import { Download } from "lucide-react";
import type { DemoCampaign } from "@/lib/demo/dashboard";

/** Valores numéricos em pt-BR, sem símbolo de moeda, para abrir no Excel. */
function money(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

function percent(ratio: number): string {
  return `${(ratio * 100).toFixed(2).replace(".", ",")}%`;
}

function variation(pct: number): string {
  return `${pct > 0 ? "+" : ""}${pct.toFixed(1).replace(".", ",")}`;
}

function csvCell(value: string | number): string {
  return `"${String(value).replaceAll('"', '""')}"`;
}

/**
 * Único ponto com JavaScript no painel profissional: o filtro é apenas
 * informativo (a fonte tem 30 dias fixos) e o CSV é gerado no navegador.
 */
export function CampaignTools({ campaigns }: { campaigns: DemoCampaign[] }) {
  const selectId = useId();
  const hintId = useId();

  function exportCsv() {
    const header = [
      "Campanha",
      "Status",
      "Investimento (R$)",
      "Conversas",
      "CPL (R$)",
      "CTR",
      "Impressões",
      "Cliques",
      "Orçamento diário (R$)",
      "Variação do CPL (%)",
    ];
    const rows = campaigns.map((campaign) => [
      campaign.name,
      campaign.status === "ACTIVE" ? "Ativa" : "Pausada",
      money(campaign.spendCents),
      campaign.leads,
      money(campaign.cplCents),
      percent(campaign.ctr),
      campaign.impressions,
      campaign.clicks,
      money(campaign.dailyBudgetCents),
      variation(campaign.variationPct),
    ]);
    const content = `\uFEFF${[header, ...rows]
      .map((row) => row.map(csvCell).join(";"))
      .join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "campanhas-ultimos-30-dias.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor={selectId} className="text-xs text-muted-foreground">
        Período
      </label>
      <select
        id={selectId}
        defaultValue="30"
        disabled
        aria-label="Últimos 30 dias, período fixo"
        aria-describedby={hintId}
        className="h-9 rounded-full border border-border bg-muted px-3 text-xs text-muted-foreground disabled:cursor-not-allowed disabled:opacity-70"
      >
        <option value="30">Últimos 30 dias</option>
      </select>
      <span id={hintId} className="sr-only">
        O período é fixo enquanto os dados são de demonstração.
      </span>
      <button
        type="button"
        onClick={exportCsv}
        aria-label="Exportar campanhas em CSV"
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-strong bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Download aria-hidden className="size-3.5" />
        Exportar CSV
      </button>
    </div>
  );
}

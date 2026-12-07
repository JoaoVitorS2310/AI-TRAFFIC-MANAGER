import type { AnalyticsContext } from "@/server/services/metrics";

export type InsightDraft = {
  type: "HIGH_CPL" | "LOW_CTR" | "CREATIVE_FATIGUE" | "BUDGET_OPPORTUNITY" | "GEO_MISMATCH";
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  title: string;
  description: string;
  recommendation: string;
  evidence: Record<string, number | string>;
  campaignId?: string;
  adId?: string;
};

function median(values: number[]) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

function fmtCents(value: number) {
  return `R$ ${(value / 100).toFixed(2).replace(".", ",")}`;
}

function fmtPct(ratio: number) {
  return `${(ratio * 100).toFixed(2).replace(".", ",")}%`;
}

/**
 * Análise determinística: regras explícitas sobre métricas já persistidas.
 * Não inventa números e não executa alterações — apenas produz evidências e recomendações.
 */
export function generateInsights(context: AnalyticsContext): InsightDraft[] {
  const drafts: InsightDraft[] = [];
  const campaigns = context.campaigns.filter((campaign) => campaign.spendCents > 0);
  if (campaigns.length === 0) return drafts;

  const medianCpl = median(campaigns.map((campaign) => campaign.cplCents));
  const medianCtr = median(campaigns.map((campaign) => campaign.ctr));

  for (const campaign of campaigns) {
    if (medianCpl > 0 && campaign.cplCents > medianCpl * 1.25) {
      const ratio = campaign.cplCents / medianCpl;
      drafts.push({
        type: "HIGH_CPL",
        severity: ratio > 1.6 ? "HIGH" : "MEDIUM",
        title: `CPL acima da mediana: ${campaign.name}`,
        description: `O custo por lead de ${fmtCents(campaign.cplCents)} é ${ratio.toFixed(2).replace(".", ",")}x a mediana das campanhas (${fmtCents(medianCpl)}), com ${campaign.leads} leads sobre ${fmtCents(campaign.spendCents)} investidos.`,
        recommendation:
          "Revisar segmentação e criativos desta campanha antes de aumentar o orçamento. Considere reduzir o investimento até que o CPL se aproxime da mediana.",
        evidence: {
          campaignName: campaign.name,
          cplCents: campaign.cplCents,
          medianCplCents: Math.round(medianCpl),
          ratio: Math.round(ratio * 100) / 100,
          leads: campaign.leads,
          spendCents: campaign.spendCents,
        },
        campaignId: campaign.id,
      });
    }

    if (medianCtr > 0 && campaign.ctr < medianCtr * 0.7) {
      drafts.push({
        type: "LOW_CTR",
        severity: "MEDIUM",
        title: `CTR baixo: ${campaign.name}`,
        description: `O CTR de ${fmtPct(campaign.ctr)} está abaixo da mediana (${fmtPct(medianCtr)}), indicando que os criativos podem não estar gerando engajamento do público.`,
        recommendation: "Testar novos criativos e revisar correspondência entre anúncio e público antes de alterar lances.",
        evidence: {
          campaignName: campaign.name,
          ctr: campaign.ctr,
          medianCtr,
          clicks: campaign.clicks,
          impressions: campaign.impressions,
        },
        campaignId: campaign.id,
      });
    }
  }

  const rankedAds = [...context.ads]
    .filter((ad) => ad.spendCents > 0 && ad.leads > 0)
    .sort((a, b) => a.cplCents - b.cplCents);
  if (rankedAds.length >= 2) {
    const best = rankedAds[0];
    const worst = rankedAds[rankedAds.length - 1];
    if (worst.cplCents > best.cplCents * 1.5) {
      drafts.push({
        type: "CREATIVE_FATIGUE",
        severity: "MEDIUM",
        title: "Grande diferença de CPL entre criativos",
        description: `O anúncio "${worst.name}" teve CPL de ${fmtCents(worst.cplCents)} contra ${fmtCents(best.cplCents)} de "${best.name}", uma diferença de ${(worst.cplCents / best.cplCents).toFixed(2).replace(".", ",")}x.`,
        recommendation: "Priorizar o formato do anúncio com melhor CPL e testar variações inspiradas nele; avaliar pausa do pior anúncio com aprovação humana.",
        evidence: {
          bestAd: best.name,
          bestCplCents: best.cplCents,
          worstAd: worst.name,
          worstCplCents: worst.cplCents,
        },
        adId: worst.id,
      });
    }
  }

  const bestCampaign = [...campaigns].sort((a, b) => a.cplCents - b.cplCents)[0];
  if (bestCampaign && medianCpl > 0 && bestCampaign.cplCents < medianCpl * 0.8) {
    drafts.push({
      type: "BUDGET_OPPORTUNITY",
      severity: "LOW",
      title: `Oportunidade de investimento: ${bestCampaign.name}`,
      description: `Esta campanha tem CPL de ${fmtCents(bestCampaign.cplCents)}, abaixo da mediana (${fmtCents(medianCpl)}), com ${bestCampaign.leads} leads gerados.`,
      recommendation: "Considerar aumento gradual de orçamento, respeitando os limites do plano e validando o impacto nos próximos 7 dias.",
      evidence: {
        campaignName: bestCampaign.name,
        cplCents: bestCampaign.cplCents,
        medianCplCents: Math.round(medianCpl),
        leads: bestCampaign.leads,
      },
      campaignId: bestCampaign.id,
    });
  }

  for (const item of context.geo) {
    if (item.leads > 0 && item.cplCents > context.totals.cplCents * 1.4) {
      drafts.push({
        type: "GEO_MISMATCH",
        severity: "LOW",
        title: `CPL elevado em ${item.location}`,
        description: `A localização ${item.location} apresentou CPL de ${fmtCents(item.cplCents)} contra ${fmtCents(context.totals.cplCents)} no geral, com ${item.leads} leads.`,
        recommendation: "Verificar segmentação geográfica e adaptar mensagem/oferta para essa região antes de ampliar o público.",
        evidence: {
          location: item.location,
          cplCents: item.cplCents,
          overallCplCents: context.totals.cplCents,
          leads: item.leads,
        },
      });
    }
  }

  return drafts.slice(0, 10);
}

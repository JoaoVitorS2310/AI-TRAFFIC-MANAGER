import { prisma } from "@/server/db/prisma";
import { getDemoDashboardData, type DailyPoint, type DemoAd, type DemoCampaign, type DemoGeo } from "@/lib/demo/dashboard";
import { getCompanyProfile, type CompanyProfileView } from "./company-profile";

export type AnalyticsContext = {
  source: "meta" | "demo";
  label: string;
  company?: CompanyProfileView | null;
  selectedCampaignId?: string | null;
  selectedCampaignName?: string | null;
  period: { start: string; end: string };
  totals: { spendCents: number; leads: number; cplCents: number };
  campaigns: DemoCampaign[];
  ads: DemoAd[];
  geo: DemoGeo[];
  daily: DailyPoint[];
};

function cpl(spendCents: number, leads: number) {
  return leads > 0 ? Math.round(spendCents / leads) : 0;
}

/**
 * Fonte única de métricas para a IA: usa somente dados persistidos da Meta quando
 * existirem. Enquanto a integração (Etapa 6) não roda, usa o conjunto fictício
 * marcado como DEMONSTRAÇÃO — nunca misturando as duas origens.
 */
export async function getAnalyticsContext(organizationId: string): Promise<AnalyticsContext> {
  const realMetrics = await prisma.metricDaily.findMany({
    where: { organizationId, source: "META" },
    include: { campaign: { select: { name: true, status: true } } },
    take: 5000,
    orderBy: { date: "desc" },
  });

  if (realMetrics.length === 0) {
    const demo = getDemoDashboardData();
    return {
      source: "demo",
      label: demo.meta.label,
      company: await getCompanyProfile(organizationId),
      period: demo.period,
      totals: {
        spendCents: demo.current.spendCents,
        leads: demo.current.leads,
        cplCents: demo.current.cplCents,
      },
      campaigns: demo.campaigns,
      ads: demo.ads,
      geo: demo.geo,
      daily: demo.timeseries,
    };
  }

  const spendCents = realMetrics.reduce((total, item) => total + item.spendCents, 0);
  const leads = realMetrics.reduce((total, item) => total + item.leads, 0);
  const impressions = realMetrics.reduce((total, item) => total + item.impressions, 0);
  const clicks = realMetrics.reduce((total, item) => total + item.clicks, 0);

  const byCampaign = new Map<string, DemoCampaign>();
  for (const metric of realMetrics) {
    if (!metric.campaign) continue;
    const current = byCampaign.get(metric.campaignId!) ?? {
      id: metric.campaignId!,
      name: metric.campaign.name,
      status: metric.campaign.status === "ACTIVE" ? ("ACTIVE" as const) : ("PAUSED" as const),
      spendCents: 0,
      leads: 0,
      cplCents: 0,
      ctr: 0,
      impressions: 0,
      clicks: 0,
      dailyBudgetCents: 0,
      variationPct: 0,
    };
    current.spendCents += metric.spendCents;
    current.leads += metric.leads;
    current.impressions += metric.impressions;
    current.clicks += metric.clicks;
    byCampaign.set(metric.campaignId!, current);
  }

  const campaigns = [...byCampaign.values()].map((campaign) => ({
    ...campaign,
    cplCents: cpl(campaign.spendCents, campaign.leads),
    ctr: campaign.impressions > 0 ? campaign.clicks / campaign.impressions : 0,
  }));

  const geoRows = await prisma.geoMetricDaily.findMany({
    where: { organizationId, source: "META" },
    take: 2000,
  });
  const byGeo = new Map<string, DemoGeo>();
  for (const row of geoRows) {
    const key = [row.country, row.region, row.city].filter(Boolean).join(" / ") || "Não informado";
    const current = byGeo.get(key) ?? { location: key, leads: 0, spendCents: 0, cplCents: 0 };
    current.leads += row.leads;
    current.spendCents += row.spendCents;
    byGeo.set(key, current);
  }
  const geo = [...byGeo.values()]
    .map((item) => ({ ...item, cplCents: cpl(item.spendCents, item.leads) }))
    .sort((a, b) => b.leads - a.leads);

  const sortedDates = [...realMetrics].sort((a, b) => a.date.getTime() - b.date.getTime());

  return {
    source: "meta",
    label: "DADOS REAIS · META ADS",
    company: await getCompanyProfile(organizationId),
    period: {
      start: sortedDates[0].date.toISOString().slice(0, 10),
      end: sortedDates[sortedDates.length - 1].date.toISOString().slice(0, 10),
    },
    totals: { spendCents, leads, cplCents: cpl(spendCents, leads) },
    campaigns,
    ads: [], // preenchido após a sincronização de anúncios na Etapa 6
    geo,
    daily: sortedDates.map((metric) => ({
      date: metric.date.toISOString().slice(0, 10),
      label: new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(metric.date),
      spendCents: metric.spendCents,
      leads: metric.leads,
      cplCents: cpl(metric.spendCents, metric.leads),
      impressions: metric.impressions,
      clicks: metric.clicks,
    })),
  };
}

/** Reduz o contexto a uma campanha escolhida pelo usuário. */
export function filterContextByCampaign(
  context: AnalyticsContext,
  campaignId?: string | null,
): AnalyticsContext {
  if (!campaignId) return context;
  const campaign = context.campaigns.find((item) => item.id === campaignId);
  return {
    ...context,
    selectedCampaignId: campaignId,
    selectedCampaignName: campaign?.name ?? null,
    campaigns: campaign ? [campaign] : [],
    ads: campaign ? context.ads.filter((ad) => ad.campaignName === campaign.name) : [],
  };
}

export function contextSummary(context: AnalyticsContext) {
  return {
    source: context.source,
    period: context.period,
    company: context.company,
    selectedCampaignId: context.selectedCampaignId ?? null,
    selectedCampaignName: context.selectedCampaignName ?? null,
    totals: context.totals,
    campaigns: context.campaigns.map(({ id, name, spendCents, leads, cplCents, ctr }) => ({
      id,
      name,
      spendCents,
      leads,
      cplCents,
      ctr,
    })),
    ads: context.ads.map(({ id, name, spendCents, leads, cplCents, ctr }) => ({
      id,
      name,
      spendCents,
      leads,
      cplCents,
      ctr,
    })),
    geo: context.geo,
    impressions: context.daily.reduce((total, day) => total + day.impressions, 0),
    clicks: context.daily.reduce((total, day) => total + day.clicks, 0),
  };
}

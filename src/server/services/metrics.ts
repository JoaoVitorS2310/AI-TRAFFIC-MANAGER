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
  /** impressions/clicks são opcionais para manter compatibilidade com contextos montados em testes legados. */
  totals: { spendCents: number; leads: number; cplCents: number; impressions?: number; clicks?: number };
  campaigns: DemoCampaign[];
  ads: DemoAd[];
  geo: DemoGeo[];
  daily: DailyPoint[];
};

export type AnalyticsPeriod = { start: Date; end: Date };

const DAY_MS = 86_400_000;
const DEFAULT_DAYS = 30;
const MAX_DAILY_POINTS = 400;
const MAX_CAMPAIGNS = 50;
const MAX_GEO_ROWS = 100;

function defaultPeriod(now = new Date()): AnalyticsPeriod {
  const end = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999),
  );
  return { start: new Date(end.getTime() - (DEFAULT_DAYS - 1) * DAY_MS), end };
}

function cpl(spendCents: number, leads: number) {
  return leads > 0 ? Math.round(spendCents / leads) : 0;
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const ptBrDay = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(date);

/**
 * Fonte única de métricas para a IA: usa somente dados persistidos da Meta quando
 * existirem no período. Sem dados reais, usa o conjunto fictício marcado como
 * DEMONSTRAÇÃO — nunca misturando as duas origens.
 *
 * O recorte é feito no banco (WHERE date BETWEEN) e agregado com SQL (aggregate/groupBy);
 * as listas são limitadas para não carregar o histórico inteiro em memória.
 */
export async function getAnalyticsContext(
  organizationId: string,
  options?: {
    period?: AnalyticsPeriod;
    now?: Date;
    limits?: { daily?: number; campaigns?: number; geo?: number };
  },
): Promise<AnalyticsContext> {
  const period = options?.period ?? defaultPeriod(options?.now);
  const company = await getCompanyProfile(organizationId);
  const date = { gte: period.start, lte: period.end };
  const where = { organizationId, source: "META" as const, date };

  const [count, totals] = await Promise.all([
    prisma.metricDaily.count({ where }),
    prisma.metricDaily.aggregate({
      where,
      _sum: { spendCents: true, leads: true, impressions: true, clicks: true },
    }),
  ]);

  if (count === 0) {
    const demo = getDemoDashboardData();
    return {
      source: "demo",
      label: demo.meta.label,
      company,
      period: options?.period
        ? { start: isoDay(period.start), end: isoDay(period.end) }
        : demo.period,
      totals: {
        spendCents: demo.current.spendCents,
        leads: demo.current.leads,
        cplCents: demo.current.cplCents,
        impressions: demo.timeseries.reduce((total, day) => total + day.impressions, 0),
        clicks: demo.timeseries.reduce((total, day) => total + day.clicks, 0),
      },
      campaigns: demo.campaigns,
      ads: demo.ads,
      geo: demo.geo,
      daily: demo.timeseries,
    };
  }

  const spendCents = totals._sum.spendCents ?? 0;
  const leads = totals._sum.leads ?? 0;
  const impressions = totals._sum.impressions ?? 0;
  const clicks = totals._sum.clicks ?? 0;

  const [campaignGroups, dailyGroups, geoGroups] = await Promise.all([
    prisma.metricDaily.groupBy({
      by: ["campaignId"],
      where: { ...where, campaignId: { not: null } },
      _sum: { spendCents: true, leads: true, impressions: true, clicks: true },
      orderBy: { _sum: { leads: "desc" } },
      take: Math.min(options?.limits?.campaigns ?? MAX_CAMPAIGNS, 200),
    }),
    prisma.metricDaily.groupBy({
      by: ["date"],
      where,
      _sum: { spendCents: true, leads: true, impressions: true, clicks: true },
      orderBy: { date: "asc" },
      take: Math.min(options?.limits?.daily ?? MAX_DAILY_POINTS, 1000),
    }),
    prisma.geoMetricDaily.groupBy({
      by: ["country", "region", "city"],
      where: { organizationId, source: "META", date },
      _sum: { leads: true, spendCents: true },
      orderBy: { _sum: { leads: "desc" } },
      take: Math.min(options?.limits?.geo ?? MAX_GEO_ROWS, 500),
    }),
  ]);

  const campaignIds = campaignGroups.map((group) => group.campaignId).filter((id): id is string => !!id);
  const campaignRecords = campaignIds.length
    ? await prisma.campaign.findMany({
        where: { organizationId, id: { in: campaignIds } },
        select: { id: true, name: true, status: true, dailyBudgetCents: true },
      })
    : [];
  const campaignById = new Map(campaignRecords.map((campaign) => [campaign.id, campaign]));

  const campaigns: DemoCampaign[] = campaignGroups.flatMap((group) => {
    const id = group.campaignId;
    if (!id) return [];
    const record = campaignById.get(id);
    if (!record) return [];
    const groupSpend = group._sum.spendCents ?? 0;
    const groupLeads = group._sum.leads ?? 0;
    const groupImpressions = group._sum.impressions ?? 0;
    const groupClicks = group._sum.clicks ?? 0;
    return [{
      id,
      name: record.name,
      status: record.status === "ACTIVE" ? ("ACTIVE" as const) : ("PAUSED" as const),
      spendCents: groupSpend,
      leads: groupLeads,
      cplCents: cpl(groupSpend, groupLeads),
      ctr: groupImpressions > 0 ? groupClicks / groupImpressions : 0,
      impressions: groupImpressions,
      clicks: groupClicks,
      dailyBudgetCents: record.dailyBudgetCents ?? 0,
      variationPct: 0,
    }];
  });

  const geo: DemoGeo[] = geoGroups
    .map((group) => {
      const location = [group.country, group.region, group.city].filter(Boolean).join(" / ") || "Não informado";
      const geoSpend = group._sum.spendCents ?? 0;
      const geoLeads = group._sum.leads ?? 0;
      return { location, leads: geoLeads, spendCents: geoSpend, cplCents: cpl(geoSpend, geoLeads) };
    })
    .sort((a, b) => b.leads - a.leads);

  const daily: DailyPoint[] = dailyGroups.map((group) => {
    const daySpend = group._sum.spendCents ?? 0;
    const dayLeads = group._sum.leads ?? 0;
    return {
      date: isoDay(group.date),
      label: ptBrDay(group.date),
      spendCents: daySpend,
      leads: dayLeads,
      cplCents: cpl(daySpend, dayLeads),
      impressions: group._sum.impressions ?? 0,
      clicks: group._sum.clicks ?? 0,
    };
  });

  return {
    source: "meta",
    label: "DADOS REAIS · META ADS",
    company,
    period: { start: isoDay(period.start), end: isoDay(period.end) },
    totals: { spendCents, leads, cplCents: cpl(spendCents, leads), impressions, clicks },
    campaigns,
    ads: [], // preenchido após a sincronização de anúncios na Etapa 6
    geo,
    daily,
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
    totals: {
      spendCents: context.totals.spendCents,
      leads: context.totals.leads,
      cplCents: context.totals.cplCents,
      impressions: context.totals.impressions ?? context.daily.reduce((total, day) => total + day.impressions, 0),
      clicks: context.totals.clicks ?? context.daily.reduce((total, day) => total + day.clicks, 0),
    },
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
    impressions: context.totals.impressions ?? context.daily.reduce((total, day) => total + day.impressions, 0),
    clicks: context.totals.clicks ?? context.daily.reduce((total, day) => total + day.clicks, 0),
  };
}

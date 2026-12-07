/**
 * Conjunto fictício de demonstração. Nunca gravar no banco do usuário e nunca
 * apresentar sem o rótulo DEMONSTRAÇÃO. A Etapa 6 trocará esta fonte por
 * métricas reais persistidas da Meta Marketing API.
 */

export const DEMO_LABEL = "DEMONSTRAÇÃO";

export type DailyPoint = {
  date: string;
  label: string;
  spendCents: number;
  leads: number;
  cplCents: number;
  impressions: number;
  clicks: number;
};

export type DemoCampaign = {
  id: string;
  name: string;
  status: "ACTIVE" | "PAUSED";
  spendCents: number;
  leads: number;
  cplCents: number;
  ctr: number;
  impressions: number;
  clicks: number;
  dailyBudgetCents: number;
  variationPct: number;
};

export type DemoAd = {
  id: string;
  name: string;
  campaignName: string;
  status: "ACTIVE" | "PAUSED";
  spendCents: number;
  leads: number;
  cplCents: number;
  ctr: number;
};

export type DemoGeo = {
  location: string;
  leads: number;
  spendCents: number;
  cplCents: number;
};

export type DashboardData = {
  period: { start: string; end: string };
  current: { spendCents: number; leads: number; cplCents: number; todaySpendCents: number };
  previous: { spendCents: number; leads: number; cplCents: number };
  variation: { spendPct: number; leadsPct: number; cplPct: number };
  timeseries: DailyPoint[];
  campaigns: DemoCampaign[];
  ads: DemoAd[];
  geo: DemoGeo[];
  meta: { source: "demo"; label: string; generatedAt: string };
};

const CAMPAIGNS = [
  { id: "demo-c1", name: "Clínica Goiânia · Captação", weight: 0.46, cplFactor: 0.92, budget: 150000 },
  { id: "demo-c2", name: "Especialidades · Conversão", weight: 0.31, cplFactor: 1.08, budget: 100000 },
  { id: "demo-c3", name: "Retargeting WhatsApp", weight: 0.23, cplFactor: 0.84, budget: 80000 },
] as const;

const ADS = [
  { id: "demo-a1", name: "Vídeo depoimento · Vertical", campaignIndex: 0, weight: 0.42, cplFactor: 0.78, status: "ACTIVE" as const },
  { id: "demo-a2", name: "Carrossel exames · Estático", campaignIndex: 0, weight: 0.31, cplFactor: 1.05, status: "ACTIVE" as const },
  { id: "demo-a3", name: "Estátua · Oferta inauguração", campaignIndex: 0, weight: 0.27, cplFactor: 1.38, status: "PAUSED" as const },
  { id: "demo-a4", name: "Especialidade cardiology · Vídeo", campaignIndex: 1, weight: 0.55, cplFactor: 0.95, status: "ACTIVE" as const },
  { id: "demo-a5", name: "Check-list preparo · Carrossel", campaignIndex: 1, weight: 0.45, cplFactor: 1.16, status: "ACTIVE" as const },
  { id: "demo-a6", name: "Recuperando carrinho · WhatsApp", campaignIndex: 2, weight: 1, cplFactor: 0.88, status: "ACTIVE" as const },
];

const GEO = [
  { location: "Goiânia, GO", weight: 0.42 },
  { location: "São Paulo, SP", weight: 0.25 },
  { location: "Belo Horizonte, MG", weight: 0.18 },
  { location: "Salvador, BA", weight: 0.15 },
] as const;

function wave(index: number, base: number, amplitude: number) {
  return Math.round(base + amplitude * Math.sin(index * 0.7) + amplitude * 0.4 * Math.cos(index * 1.3));
}

function dayAt(offsetFromToday: number): Date {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  date.setUTCDate(date.getUTCDate() + offsetFromToday);
  return date;
}

function sum(list: DailyPoint[], key: "spendCents" | "leads" | "impressions" | "clicks") {
  return list.reduce((total, item) => total + item[key], 0);
}

function cpl(spendCents: number, leads: number) {
  return leads > 0 ? Math.round(spendCents / leads) : 0;
}

function pct(current: number, previous: number) {
  if (previous === 0) return 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export function getDemoDashboardData(): DashboardData {
  const days: DailyPoint[] = Array.from({ length: 60 }, (_, index) => {
    const date = dayAt(index - 59);
    const spendCents = wave(index, 118000, 26000);
    const leads = Math.max(4, wave(index, 19, 7));
    const impressions = wave(index, 26000, 6000);
    const clicks = Math.round(impressions * (0.018 + (index % 7) * 0.001));
    return {
      date: date.toISOString().slice(0, 10),
      label: new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(date),
      spendCents,
      leads,
      cplCents: cpl(spendCents, leads),
      impressions,
      clicks,
    };
  });

  const currentDays = days.slice(30);
  const previousDays = days.slice(0, 30);
  const currentSpend = sum(currentDays, "spendCents");
  const currentLeads = sum(currentDays, "leads");
  const previousSpend = sum(previousDays, "spendCents");
  const previousLeads = sum(previousDays, "leads");

  const campaigns: DemoCampaign[] = CAMPAIGNS.map((campaign, index) => {
    const spendCents = Math.round(currentSpend * campaign.weight);
    const leads = Math.round(currentLeads * campaign.weight * (2 - campaign.cplFactor));
    const impressions = Math.round(sum(currentDays, "impressions") * campaign.weight);
    const clicks = Math.round(sum(currentDays, "clicks") * campaign.weight);
    return {
      id: campaign.id,
      name: campaign.name,
      status: index === 2 ? "PAUSED" : "ACTIVE",
      spendCents,
      leads,
      cplCents: cpl(spendCents, leads),
      ctr: impressions > 0 ? clicks / impressions : 0,
      impressions,
      clicks,
      dailyBudgetCents: campaign.budget,
      variationPct: [12.4, -4.8, 21.7][index],
    };
  });

  const ads: DemoAd[] = ADS.map((ad) => {
    const campaign = campaigns[ad.campaignIndex];
    const spendCents = Math.round(campaign.spendCents * ad.weight);
    const leads = Math.round(campaign.leads * ad.weight * (1 / ad.cplFactor));
    const clicks = Math.round(campaign.clicks * ad.weight);
    return {
      id: ad.id,
      name: ad.name,
      campaignName: campaign.name,
      status: ad.status,
      spendCents,
      leads,
      cplCents: cpl(spendCents, leads),
      ctr: campaign.impressions > 0 ? clicks / (campaign.impressions * ad.weight) : 0,
    };
  });

  const geo: DemoGeo[] = GEO.map((item) => {
    const leads = Math.round(currentLeads * item.weight);
    const spendCents = Math.round(currentSpend * item.weight);
    return {
      location: item.location,
      leads,
      spendCents,
      cplCents: cpl(spendCents, leads),
    };
  });

  return {
    period: {
      start: currentDays[0].date,
      end: currentDays[currentDays.length - 1].date,
    },
    current: {
      spendCents: currentSpend,
      leads: currentLeads,
      cplCents: cpl(currentSpend, currentLeads),
      todaySpendCents: days[days.length - 1].spendCents,
    },
    previous: {
      spendCents: previousSpend,
      leads: previousLeads,
      cplCents: cpl(previousSpend, previousLeads),
    },
    variation: {
      spendPct: pct(currentSpend, previousSpend),
      leadsPct: pct(currentLeads, previousLeads),
      cplPct: pct(cpl(currentSpend, currentLeads), cpl(previousSpend, previousLeads)),
    },
    timeseries: currentDays.map(({ date, label, spendCents, leads, cplCents, impressions, clicks }) => ({
      date,
      label,
      spendCents,
      leads,
      cplCents,
      impressions,
      clicks,
    })),
    campaigns,
    ads,
    geo,
    meta: {
      source: "demo",
      label: DEMO_LABEL,
      generatedAt: new Date().toISOString(),
    },
  };
}

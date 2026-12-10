import { prisma } from "@/server/db/prisma";
import { getPlanLimits } from "@/lib/plans/limits";
import { effectivePlanCode } from "@/server/billing/subscriptions";
import type { AdAccountStatus, MetaObjectStatus } from "@/generated/prisma/enums";
import { graphGet, graphGetAll } from "./client";
import { chunksOfDays, deriveMetrics, type RawInsight } from "./insights";

type MetaCampaign = {
  id: string;
  name: string;
  status: string;
  daily_budget?: string;
  lifetime_budget?: string;
  start_time?: string;
  end_time?: string;
  objective?: string;
};

type MetaAdSet = {
  id: string;
  name: string;
  status: string;
  campaign_id?: string;
  daily_budget?: string;
  lifetime_budget?: string;
  start_time?: string;
  end_time?: string;
  targeting?: Record<string, unknown>;
};

type MetaAd = {
  id: string;
  name: string;
  status: string;
  adset_id?: string;
  creative?: { id?: string; name?: string };
};

type MetaAccount = { id: string; name: string; currency: string; timezone: string };

function safeDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function metaStatus(value: string): MetaObjectStatus {
  const upper = value.toUpperCase();
  if (upper === "ACTIVE" || upper === "PAUSED" || upper === "DELETED" || upper === "ARCHIVED") {
    return upper;
  }
  return "ACTIVE";
}

function dateKey(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : new Date(date.toISOString().slice(0, 10));
}

export type SyncResult = {
  adAccountId: string;
  campaigns: number;
  adSets: number;
  ads: number;
  metricRows: number;
  geoRows: number;
};

/**
 * Sincroniza uma conta real da Meta. Nunca grava dados fictícios: todas as
 * linhas inseridas aqui têm source META e organizationId da organização autenticada.
 */
export async function syncAdAccount(input: {
  organizationId: string;
  connectionId: string;
  metaAccountId: string;
  accessToken: string;
  days?: number;
}): Promise<SyncResult> {
  const { organizationId, connectionId, metaAccountId, accessToken } = input;
  const accountExternalId = `act_${metaAccountId}`;
  const days = Math.min(Math.max(input.days ?? 30, 1), 90);

  const account = await graphGet<MetaAccount>(`/${accountExternalId}`, accessToken, {
    fields: "id,name,currency,timezone",
  });

  const existingAccount = await prisma.adAccount.findUnique({
    where: { organizationId_metaAccountId: { organizationId, metaAccountId } },
    select: { id: true },
  });
  if (!existingAccount) {
    const subscription = await prisma.subscription.findUnique({ where: { organizationId } });
    const limits = getPlanLimits(effectivePlanCode(subscription));
    const currentCount = await prisma.adAccount.count({ where: { organizationId } });
    if (currentCount >= limits.maxAdAccounts) {
      throw new Error(`Limite do plano: ${limits.maxAdAccounts} conta(s) de anúncios`);
    }
  }

  const adAccount = await prisma.adAccount.upsert({
    where: {
      organizationId_metaAccountId: { organizationId, metaAccountId },
    },
    create: {
      organizationId,
      connectionId,
      metaAccountId,
      name: account.name,
      currency: account.currency || "BRL",
      timezone: account.timezone || "UTC",
      status: "ACTIVE" as AdAccountStatus,
      connectedAt: new Date(),
    },
    update: {
      name: account.name,
      currency: account.currency || "BRL",
      timezone: account.timezone || "UTC",
      status: "ACTIVE" as AdAccountStatus,
      lastSyncedAt: new Date(),
    },
  });

  const rawCampaigns = await graphGetAll<MetaCampaign>(`/${accountExternalId}/campaigns`, accessToken, {
    fields: "id,name,status,daily_budget,lifetime_budget,start_time,end_time,objective",
  });

  const campaignIds = new Map<string, string>();
  for (const campaign of rawCampaigns) {
    const row = await prisma.campaign.upsert({
      where: {
        adAccountId_metaCampaignId: { adAccountId: adAccount.id, metaCampaignId: campaign.id },
      },
      create: {
        organizationId,
        adAccountId: adAccount.id,
        metaCampaignId: campaign.id,
        name: campaign.name,
        status: metaStatus(campaign.status),
        objective: campaign.objective ?? null,
        dailyBudgetCents: campaign.daily_budget ? Math.round(Number(campaign.daily_budget) * 100) : null,
        lifetimeBudgetCents: campaign.lifetime_budget
          ? Math.round(Number(campaign.lifetime_budget) * 100)
          : null,
        startDate: safeDate(campaign.start_time),
        endDate: safeDate(campaign.end_time),
      },
      update: {
        name: campaign.name,
        status: metaStatus(campaign.status),
        dailyBudgetCents: campaign.daily_budget ? Math.round(Number(campaign.daily_budget) * 100) : null,
        lifetimeBudgetCents: campaign.lifetime_budget
          ? Math.round(Number(campaign.lifetime_budget) * 100)
          : null,
        endDate: safeDate(campaign.end_time),
      },
    });
    campaignIds.set(campaign.id, row.id);
  }

  const rawAdSets = await graphGetAll<MetaAdSet>(`/${accountExternalId}/adsets`, accessToken, {
    fields: "id,name,status,daily_budget,lifetime_budget,start_time,end_time,targeting,campaign_id",
  });

  const adSetIds = new Map<string, string>();
  for (const adSet of rawAdSets) {
    const campaignId = adSet.campaign_id ? campaignIds.get(adSet.campaign_id) : undefined;
    if (!campaignId) continue;
    const row = await prisma.adSet.upsert({
      where: {
        campaignId_metaAdSetId: { campaignId, metaAdSetId: adSet.id },
      },
      create: {
        organizationId,
        campaignId,
        metaAdSetId: adSet.id,
        name: adSet.name,
        status: metaStatus(adSet.status),
        dailyBudgetCents: adSet.daily_budget ? Math.round(Number(adSet.daily_budget) * 100) : null,
        lifetimeBudgetCents: adSet.lifetime_budget ? Math.round(Number(adSet.lifetime_budget) * 100) : null,
        targetingJson: (adSet.targeting ?? {}) as never,
        startDate: safeDate(adSet.start_time),
        endDate: safeDate(adSet.end_time),
      },
      update: {
        name: adSet.name,
        status: metaStatus(adSet.status),
        targetingJson: (adSet.targeting ?? {}) as never,
        endDate: safeDate(adSet.end_time),
      },
    });
    adSetIds.set(adSet.id, row.id);
  }

  const rawAds = await graphGetAll<MetaAd>(`/${accountExternalId}/ads`, accessToken, {
    fields: "id,name,status,adset_id,creative{id,name}",
  });

  const adIds = new Map<string, string>();
  for (const ad of rawAds) {
    const adSetId = ad.adset_id ? adSetIds.get(ad.adset_id) : undefined;
    if (!adSetId) continue;
    const row = await prisma.ad.upsert({
      where: { adSetId_metaAdId: { adSetId, metaAdId: ad.id } },
      create: {
        organizationId,
        adSetId,
        metaAdId: ad.id,
        name: ad.name,
        status: metaStatus(ad.status),
        creativeType: ad.creative?.name ? "meta_creative" : null,
        creativeJson: (ad.creative ?? {}) as never,
      },
      update: {
        name: ad.name,
        status: metaStatus(ad.status),
        creativeJson: (ad.creative ?? {}) as never,
      },
    });
    adIds.set(ad.id, row.id);
  }

  const until = new Date();
  const since = new Date(until);
  since.setUTCDate(since.getUTCDate() - days);
  const windows = chunksOfDays(since, until);

  let metricRows = 0;
  const levels = [
    { level: "campaign", ids: campaignIds, key: "campaign_id" as const },
    { level: "adset", ids: adSetIds, key: "adset_id" as const },
    { level: "ad", ids: adIds, key: "ad_id" as const },
  ];

  for (const entry of levels) {
    for (const window of windows) {
      const rows = await graphGetAll<RawInsight>(`/${accountExternalId}/insights`, accessToken, {
        level: entry.level,
        fields:
          "date_start,date_stop,campaign_id,adset_id,ad_id,spend,impressions,reach,clicks,actions",
        time_range: JSON.stringify(window),
        time_increment: "1",
      });

      for (const raw of rows) {
        const externalId = raw[entry.key];
        const internalId = externalId ? entry.ids.get(externalId) : undefined;
        if (!externalId || !internalId) continue;
        const date = dateKey(raw.date_start);
        if (!date) continue;
        const metrics = deriveMetrics(raw);

        const campaignId = entry.level === "campaign" ? internalId : null;
        const adSetId = entry.level === "adset" ? internalId : null;
        const adId = entry.level === "ad" ? internalId : null;
        const existing = await prisma.metricDaily.findFirst({
          where: {
            organizationId,
            adAccountId: adAccount.id,
            campaignId,
            adSetId,
            adId,
            date,
            source: "META",
          },
          select: { id: true },
        });
        const data = {
          organizationId,
          adAccountId: adAccount.id,
          campaignId,
          adSetId,
          adId,
          date,
          ...metrics,
          source: "META" as const,
        };
        if (existing) {
          await prisma.metricDaily.update({ where: { id: existing.id }, data: metrics });
        } else {
          await prisma.metricDaily.create({ data });
        }
        metricRows += 1;
      }
    }
  }

  let geoRows = 0;
  for (const window of windows) {
    let rows: RawInsight[] = [];
    try {
      rows = await graphGetAll<RawInsight>(`/${accountExternalId}/insights`, accessToken, {
        level: "campaign",
        breakdowns: "country,region,city",
        fields: "date_start,campaign_id,spend,impressions,clicks,actions,country,region,city",
        time_range: JSON.stringify(window),
        time_increment: "1",
      });
    } catch {
      // Algumas contas não habilitam city; cai para país, que é suporte básico.
      rows = await graphGetAll<RawInsight>(`/${accountExternalId}/insights`, accessToken, {
        level: "campaign",
        breakdowns: "country",
        fields: "date_start,campaign_id,spend,impressions,clicks,actions,country",
        time_range: JSON.stringify(window),
        time_increment: "1",
      });
    }

    for (const raw of rows) {
      const campaignId = raw.campaign_id ? campaignIds.get(raw.campaign_id) : undefined;
      if (!campaignId) continue;
      const date = dateKey(raw.date_start);
      if (!date) continue;
      const metrics = deriveMetrics(raw);

      const country = raw.country ?? null;
      const region = raw.region ?? null;
      const city = raw.city ?? null;
      const existing = await prisma.geoMetricDaily.findFirst({
        where: {
          organizationId,
          adAccountId: adAccount.id,
          campaignId,
          date,
          country,
          region,
          city,
          source: "META",
        },
        select: { id: true },
      });
      const geoData = {
        spendCents: metrics.spendCents,
        impressions: metrics.impressions,
        clicks: metrics.clicks,
        leads: metrics.leads,
        costPerLeadCents: metrics.costPerLeadCents,
      };
      if (existing) {
        await prisma.geoMetricDaily.update({ where: { id: existing.id }, data: geoData });
      } else {
        await prisma.geoMetricDaily.create({
          data: {
            organizationId,
            adAccountId: adAccount.id,
            campaignId,
            date,
            country,
            region,
            city,
            ...geoData,
            source: "META",
          },
        });
      }
      geoRows += 1;
    }
  }

  await prisma.auditLog.create({
    data: {
      organizationId,
      action: "META_SYNC",
      entityType: "AdAccount",
      entityId: adAccount.id,
      afterJson: { campaigns: rawCampaigns.length, adSets: rawAdSets.length, ads: rawAds.length, metricRows, geoRows },
      success: true,
    },
  });

  return {
    adAccountId: adAccount.id,
    campaigns: rawCampaigns.length,
    adSets: rawAdSets.length,
    ads: rawAds.length,
    metricRows,
    geoRows,
  };
}

export type RawInsight = {
  date_start?: string;
  date_stop?: string;
  campaign_id?: string;
  adset_id?: string;
  ad_id?: string;
  spend?: string;
  impressions?: string;
  reach?: string;
  clicks?: string;
  actions?: Array<{ action_type: string; value: string }>;
  country?: string;
  region?: string;
  city?: string;
};

const LEAD_ACTIONS = new Set([
  "lead",
  "onsite_conversion.lead_grouped",
  "offsite_conversion.fb_pixel_lead",
  "lead_grouped",
]);

export function countLeads(actions: RawInsight["actions"]) {
  if (!actions) return 0;
  return actions
    .filter((action) => LEAD_ACTIONS.has(action.action_type))
    .reduce((total, action) => total + Number(action.value || 0), 0);
}

export type DerivedMetrics = {
  spendCents: number;
  impressions: number;
  reach: number;
  clicks: number;
  leads: number;
  ctr: number;
  cpcCents: number;
  cpmCents: number;
  costPerLeadCents: number;
};

export function deriveMetrics(raw: RawInsight): DerivedMetrics {
  const spendCents = Math.round(Number(raw.spend ?? 0) * 100);
  const impressions = Number(raw.impressions ?? 0);
  const reach = Number(raw.reach ?? 0);
  const clicks = Number(raw.clicks ?? 0);
  const leads = countLeads(raw.actions);

  return {
    spendCents,
    impressions,
    reach,
    clicks,
    leads,
    ctr: impressions > 0 ? clicks / impressions : 0,
    cpcCents: clicks > 0 ? spendCents / clicks : 0,
    cpmCents: impressions > 0 ? (spendCents / impressions) * 1000 : 0,
    costPerLeadCents: leads > 0 ? spendCents / leads : 0,
  };
}

/** Janela máxima de 90 dias por chamada, exigida pela Marketing API. */
export function chunksOfDays(start: Date, end: Date, days = 90) {
  const chunks: Array<{ since: string; until: string }> = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    const chunkEnd = new Date(cursor);
    chunkEnd.setUTCDate(chunkEnd.getUTCDate() + days - 1);
    if (chunkEnd > end) chunkEnd.setTime(end.getTime());
    chunks.push({
      since: cursor.toISOString().slice(0, 10),
      until: chunkEnd.toISOString().slice(0, 10),
    });
    cursor.setTime(chunkEnd.getTime());
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return chunks;
}

import { NextResponse } from "next/server";
import { apiError } from "@/server/api-errors";
import { enforceRateLimit, guardTenant, isGuardFailure } from "@/server/api/guards";
import { createCampaignPlan, listCampaignPlans } from "@/server/campaign-plans/service";
import { createCampaignPlanSchema } from "@/server/campaign-plans/preview";

export async function GET(request: Request) {
  const guarded = await guardTenant(request, "CAMPAIGN_READ");
  if (isGuardFailure(guarded)) return guarded.response;

  const limited = await enforceRateLimit(`campaign-plans:list:${guarded.tenant.organizationId}`, 120, 60_000);
  if (limited) return limited;

  try {
    const plans = await listCampaignPlans(guarded.tenant.organizationId);
    return NextResponse.json({ plans });
  } catch (cause) {
    return apiError(cause, "Não foi possível carregar os planos.", "CAMPAIGN_PLANS_LIST_FAILED");
  }
}

export async function POST(request: Request) {
  const guarded = await guardTenant(request, "PROPOSAL_APPROVE");
  if (isGuardFailure(guarded)) return guarded.response;

  const limited = await enforceRateLimit(`campaign-plans:create:${guarded.tenant.organizationId}:${guarded.tenant.userId}`, 30, 60_000);
  if (limited) return limited;

  const parsed = createCampaignPlanSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Respostas inválidas" }, { status: 400 });
  }

  try {
    const plan = await createCampaignPlan(guarded.tenant.organizationId, guarded.tenant.userId, parsed.data.answers);
    return NextResponse.json({ plan }, { status: 201 });
  } catch (cause) {
    return apiError(cause, "Não foi possível salvar o plano.", "CAMPAIGN_PLAN_CREATE_FAILED");
  }
}

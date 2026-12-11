import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/server/api-errors";
import { enforceRateLimit, guardTenant, isGuardFailure } from "@/server/api/guards";
import { applyCampaignPlanAction, findCampaignPlan } from "@/server/campaign-plans/service";

const patchSchema = z.object({
  action: z.enum(["approve", "reject", "publish", "activate", "cancel"]),
  confirmPhrase: z.string().trim().max(100).optional(),
});

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const guarded = await guardTenant(request, "CAMPAIGN_READ");
  if (isGuardFailure(guarded)) return guarded.response;

  const limited = await enforceRateLimit(`campaign-plans:get:${guarded.tenant.organizationId}`, 120, 60_000);
  if (limited) return limited;

  try {
    const { id } = await params;
    const plan = await findCampaignPlan(guarded.tenant.organizationId, id);
    if (!plan) return NextResponse.json({ error: "Plano não encontrado" }, { status: 404 });
    return NextResponse.json({ plan });
  } catch (cause) {
    return apiError(cause, "Não foi possível carregar o plano.", "CAMPAIGN_PLAN_GET_FAILED");
  }
}

export async function PATCH(request: Request, { params }: Context) {
  const guarded = await guardTenant(request, "PROPOSAL_APPROVE");
  if (isGuardFailure(guarded)) return guarded.response;

  const limited = await enforceRateLimit(`campaign-plans:action:${guarded.tenant.organizationId}:${guarded.tenant.userId}`, 20, 60_000);
  if (limited) return limited;

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ação inválida" }, { status: 400 });

  try {
    const { id } = await params;
    const outcome = await applyCampaignPlanAction(
      guarded.tenant.organizationId,
      guarded.tenant.userId,
      id,
      parsed.data.action,
      parsed.data.confirmPhrase,
    );
    if (!outcome.ok) {
      return NextResponse.json(
        {
          error: outcome.error,
          ...(outcome.blocked ? { blocked: true } : {}),
        },
        { status: outcome.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json({ plan: outcome.plan });
  } catch (cause) {
    return apiError(cause, "Não foi possível concluir a ação.", "CAMPAIGN_PLAN_ACTION_FAILED");
  }
}

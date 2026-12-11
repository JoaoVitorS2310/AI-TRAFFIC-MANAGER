import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/server/api-errors";
import { enforceRateLimit, guardTenant, isGuardFailure } from "@/server/api/guards";
import { decideCreativeEditPlan, findCreativeEditPlan } from "@/server/creative-edits/service";

const patchSchema = z.object({
  action: z.enum(["approve", "reject"]),
  confirmPhrase: z.string().trim().max(100).optional(),
});

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const guarded = await guardTenant(request, "CREATIVE_READ");
  if (isGuardFailure(guarded)) return guarded.response;

  const limited = await enforceRateLimit(`creative-edits:get:${guarded.tenant.organizationId}`, 120, 60_000);
  if (limited) return limited;

  try {
    const { id } = await params;
    const edit = await findCreativeEditPlan(guarded.tenant.organizationId, id);
    if (!edit) return NextResponse.json({ error: "Plano de edição não encontrado" }, { status: 404 });
    return NextResponse.json({ edit });
  } catch (cause) {
    return apiError(cause, "Não foi possível carregar o plano de edição.", "CREATIVE_EDIT_GET_FAILED");
  }
}

export async function PATCH(request: Request, { params }: Context) {
  const guarded = await guardTenant(request, "CREATIVE_UPLOAD");
  if (isGuardFailure(guarded)) return guarded.response;

  const limited = await enforceRateLimit(`creative-edits:decide:${guarded.tenant.organizationId}:${guarded.tenant.userId}`, 20, 60_000);
  if (limited) return limited;

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ação inválida" }, { status: 400 });

  try {
    const { id } = await params;
    const outcome = await decideCreativeEditPlan(
      guarded.tenant.organizationId,
      guarded.tenant.userId,
      id,
      parsed.data.action,
      parsed.data.confirmPhrase,
    );
    if (outcome.error) return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    return NextResponse.json({ edit: "edit" in outcome ? outcome.edit : null });
  } catch (cause) {
    return apiError(cause, "Não foi possível concluir a decisão.", "CREATIVE_EDIT_DECISION_FAILED");
  }
}

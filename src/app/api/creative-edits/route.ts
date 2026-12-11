import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/server/api-errors";
import { enforceRateLimit, guardTenant, isGuardFailure } from "@/server/api/guards";
import { createCreativeEditPlan, listCreativeEditPlans } from "@/server/creative-edits/service";

const createSchema = z.object({
  assetId: z.string().cuid(),
  format: z.enum(["9:16", "4:5", "1:1"]),
  notes: z.string().trim().max(2000).optional(),
});

export async function GET(request: Request) {
  const guarded = await guardTenant(request, "CREATIVE_READ");
  if (isGuardFailure(guarded)) return guarded.response;

  const limited = await enforceRateLimit(`creative-edits:list:${guarded.tenant.organizationId}`, 120, 60_000);
  if (limited) return limited;

  const rawAssetId = new URL(request.url).searchParams.get("assetId");
  const assetId = rawAssetId ? z.string().cuid().safeParse(rawAssetId) : null;
  if (rawAssetId && !assetId?.success) {
    return NextResponse.json({ error: "assetId inválido" }, { status: 400 });
  }

  try {
    const edits = await listCreativeEditPlans(guarded.tenant.organizationId, assetId?.success ? assetId.data : undefined);
    return NextResponse.json({ edits });
  } catch (cause) {
    return apiError(cause, "Não foi possível carregar os planos de edição.", "CREATIVE_EDIT_LIST_FAILED");
  }
}

export async function POST(request: Request) {
  const guarded = await guardTenant(request, "CREATIVE_UPLOAD");
  if (isGuardFailure(guarded)) return guarded.response;

  const limited = await enforceRateLimit(`creative-edits:create:${guarded.tenant.organizationId}:${guarded.tenant.userId}`, 30, 60_000);
  if (limited) return limited;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

  try {
    const edit = await createCreativeEditPlan({
      organizationId: guarded.tenant.organizationId,
      userId: guarded.tenant.userId,
      assetId: parsed.data.assetId,
      format: parsed.data.format,
      notes: parsed.data.notes ?? null,
    });
    if (!edit) return NextResponse.json({ error: "Vídeo não encontrado" }, { status: 404 });
    return NextResponse.json({ edit }, { status: 201 });
  } catch (cause) {
    return apiError(cause, "Não foi possível criar o plano de edição.", "CREATIVE_EDIT_CREATE_FAILED");
  }
}

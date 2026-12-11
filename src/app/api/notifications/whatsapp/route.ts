import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/server/api-errors";
import { enforceRateLimit, guardTenant, isGuardFailure } from "@/server/api/guards";
import { getWhatsAppPreference, handleWhatsAppAction } from "@/server/notifications/whatsapp";

const postSchema = z.object({
  action: z.enum(["opt-in", "opt-out", "verify"]),
  phone: z.string().trim().max(30).optional(),
  code: z.string().trim().max(20).optional(),
});

export async function GET(request: Request) {
  const guarded = await guardTenant(request, "CAMPAIGN_READ");
  if (isGuardFailure(guarded)) return guarded.response;

  const limited = await enforceRateLimit(`whatsapp:get:${guarded.tenant.organizationId}`, 120, 60_000);
  if (limited) return limited;

  try {
    return NextResponse.json(await getWhatsAppPreference(guarded.tenant.organizationId));
  } catch (cause) {
    return apiError(cause, "Não foi possível carregar a preferência de WhatsApp.", "WHATSAPP_PREFERENCE_FAILED");
  }
}

export async function POST(request: Request) {
  const guarded = await guardTenant(request, "WHATSAPP_MANAGE");
  if (isGuardFailure(guarded)) return guarded.response;

  const limited = await enforceRateLimit(
    `whatsapp:${guarded.tenant.organizationId}:${guarded.tenant.userId}`,
    10,
    60_000,
  );
  if (limited) return limited;

  const parsed = postSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

  try {
    const outcome = await handleWhatsAppAction({
      organizationId: guarded.tenant.organizationId,
      userId: guarded.tenant.userId,
      ...parsed.data,
    });
    return NextResponse.json(outcome.body, { status: outcome.status });
  } catch (cause) {
    return apiError(cause, "Não foi possível salvar a preferência.", "WHATSAPP_ACTION_FAILED");
  }
}

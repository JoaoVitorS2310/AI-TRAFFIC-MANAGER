import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/server/api-errors";
import { enforceRateLimit, guardTenant, isGuardFailure } from "@/server/api/guards";
import { getCreditsOverview, requestCreditTopup } from "@/server/credits/service";

const topupSchema = z.object({
  amountCents: z.number().int().min(100).max(10_000_000),
});

export async function GET(request: Request) {
  const guarded = await guardTenant(request, "CAMPAIGN_READ");
  if (isGuardFailure(guarded)) return guarded.response;

  const limited = await enforceRateLimit(`credits:get:${guarded.tenant.organizationId}`, 120, 60_000);
  if (limited) return limited;

  try {
    return NextResponse.json(await getCreditsOverview(guarded.tenant.organizationId));
  } catch (cause) {
    return apiError(cause, "Não foi possível carregar seus créditos.", "CREDITS_GET_FAILED");
  }
}

export async function POST(request: Request) {
  const guarded = await guardTenant(request, "BILLING_MANAGE");
  if (isGuardFailure(guarded)) return guarded.response;

  const limited = await enforceRateLimit(`credits:topup:${guarded.tenant.organizationId}:${guarded.tenant.userId}`, 10, 60 * 60_000);
  if (limited) return limited;

  const parsed = topupSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Valor inválido: use centavos entre 100 e 10000000" }, { status: 400 });
  }

  try {
    const result = await requestCreditTopup({
      organizationId: guarded.tenant.organizationId,
      userId: guarded.tenant.userId,
      amountCents: parsed.data.amountCents,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (cause) {
    return apiError(cause, "Não foi possível registrar a recarga.", "CREDITS_TOPUP_FAILED");
  }
}

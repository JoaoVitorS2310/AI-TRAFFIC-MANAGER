import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { changePlan, subscriptionView } from "@/server/billing/subscriptions";

const schema = z.object({ planCode: z.enum(["BASIC", "PRO", "PREMIUM"]) });

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "BILLING_MANAGE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Plano inválido" }, { status: 400 });

  const env = getServerEnv();
  // Com Stripe ativo, nenhuma troca de plano acontece sem pagamento verificado.
  if (env.STRIPE_SECRET_KEY) {
    return NextResponse.json(
      { error: "Use o checkout do Stripe para assinar ou o portal para cancelar." },
      { status: 403 },
    );
  }

  const result = await changePlan(tenant.organizationId, parsed.data.planCode, tenant.userId);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ subscription: await subscriptionView(tenant.organizationId) });
}

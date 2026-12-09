import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { getPaymentGateway } from "@/server/billing/gateway";

const schema = z.object({
  planCode: z.enum(["BASIC", "PRO", "PREMIUM"]),
  cycle: z.enum(["monthly", "annual"]).default("monthly"),
  returnTo: z.string().regex(/^\/[a-z0-9-]*$/, "Destino inválido").default("/pagamento"),
});

export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "BILLING_MANAGE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

  const gateway = getPaymentGateway();
  if (!gateway.configured) {
    return NextResponse.json(
      { error: "Checkout indisponível: STRIPE_SECRET_KEY não configurada." },
      { status: 503 },
    );
  }

  const base = getServerEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const separator = parsed.data.returnTo.includes("?") ? "&" : "?";

  try {
    const { clientSecret } = await gateway.createEmbeddedCheckout({
      organizationId: tenant.organizationId,
      userId: tenant.userId,
      planCode: parsed.data.planCode,
      cycle: parsed.data.cycle,
      customerEmail: tenant.userEmail,
      successUrl: `${base}${parsed.data.returnTo}${separator}checkout=success`,
      cancelUrl: `${base}${parsed.data.returnTo}${separator}checkout=cancel`,
    });
    return NextResponse.json({ clientSecret });
  } catch (error) {
    console.error("Falha ao criar checkout incorporado:", error);
    return NextResponse.json({ error: "Não foi possível iniciar o pagamento" }, { status: 500 });
  }
}

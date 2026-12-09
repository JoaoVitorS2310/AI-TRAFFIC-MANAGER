import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { getStripe } from "@/server/billing/stripe";

/** Abre o portal do Stripe para cancelar ou alterar o método de pagamento. */
export async function POST(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  try {
    await requirePermission(tenant.organizationId, tenant.userId, "BILLING_MANAGE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const subscription = await prisma.subscription.findUnique({
    where: { organizationId: tenant.organizationId },
    select: { externalCustomerId: true },
  });
  if (!subscription?.externalCustomerId) {
    return NextResponse.json({ error: "Nenhuma assinatura do Stripe vinculada" }, { status: 400 });
  }

  try {
    const base = getServerEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    const session = await getStripe().billingPortal.sessions.create({
      customer: subscription.externalCustomerId,
      return_url: `${base}/settings`,
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Falha ao abrir portal do Stripe:", error);
    return NextResponse.json({ error: "Não foi possível abrir o portal" }, { status: 500 });
  }
}

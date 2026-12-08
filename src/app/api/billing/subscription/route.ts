import { NextResponse } from "next/server";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { subscriptionView } from "@/server/billing/subscriptions";

export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  return NextResponse.json({ subscription: await subscriptionView(tenant.organizationId) });
}

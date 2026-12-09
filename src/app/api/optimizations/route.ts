import { NextResponse } from "next/server";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";

export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const insightId = new URL(request.url).searchParams.get("insightId");
  const proposals = await prisma.optimizationProposal.findMany({
    where: { organizationId: tenant.organizationId, ...(insightId ? { insightId } : {}) },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ proposals });
}

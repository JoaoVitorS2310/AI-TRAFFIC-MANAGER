import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";

const querySchema = z.object({ insightId: z.string().cuid().optional() });

export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    insightId: url.searchParams.get("insightId") ?? undefined,
  });
  if (!parsed.success) return NextResponse.json({ error: "Parâmetro inválido" }, { status: 400 });

  const insightId = parsed.data.insightId;
  const proposals = await prisma.optimizationProposal.findMany({
    where: { organizationId: tenant.organizationId, ...(insightId ? { insightId } : {}) },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ proposals });
}

import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { generateReport } from "@/server/reports/service";

function authorized(secret: string | null, request: Request) {
  const configured = process.env.CRON_SECRET;
  if (!secret || !configured) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(configured);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Agendar via Vercel Cron, n8n ou outro scheduler externo. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const secret = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? url.searchParams.get("secret");
  if (!authorized(secret, request)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const organizations = await prisma.organization.findMany({
    select: { id: true },
    take: 500,
  });

  const results: Array<{ organizationId: string; type: string; status: string }> = [];
  for (const organization of organizations) {
    for (const type of ["WEEKLY", "MONTHLY"] as const) {
      try {
        const report = await generateReport(organization.id, type);
        results.push({ organizationId: organization.id, type, status: report.status });
      } catch (error) {
        console.error(`Falha no relatório agendado ${organization.id}/${type}:`, error);
        results.push({ organizationId: organization.id, type, status: "FAILED" });
      }
    }
  }

  return NextResponse.json({ generated: results.length, results });
}

import { NextResponse } from "next/server";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { listReports, readSnapshot } from "@/server/reports/service";

export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const reports = await listReports(tenant.organizationId);
  return NextResponse.json({
    reports: reports.map(({ snapshotJson, ...report }) => ({
      ...report,
      source: readSnapshot(snapshotJson)?.source ?? null,
    })),
  });
}

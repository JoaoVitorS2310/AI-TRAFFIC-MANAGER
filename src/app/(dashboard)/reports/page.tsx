import { requireTenant } from "@/server/auth/tenant";
import { listReports, readSnapshot } from "@/server/reports/service";
import { ReportsPanel, type ReportView } from "@/components/reports/reports-panel";

export const metadata = { title: "Relatórios" };

export default async function ReportsPage() {
  const tenant = await requireTenant();
  const reports = await listReports(tenant.organizationId);

  const items: ReportView[] = reports.map((report) => ({
    id: report.id,
    type: report.type,
    status: report.status,
    periodStart: report.periodStart.toISOString().slice(0, 10),
    periodEnd: report.periodEnd.toISOString().slice(0, 10),
    createdAt: report.createdAt.toISOString(),
    source: readSnapshot(report.snapshotJson)?.source ?? null,
  }));

  return <ReportsPanel initialReports={items} />;
}

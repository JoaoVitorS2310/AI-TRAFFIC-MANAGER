import { FileText } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { listReports, readSnapshot } from "@/server/reports/service";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Badge } from "@/components/ui/badge";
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

  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Relatórios"
          description="Resumos semanais e mensais com métricas congeladas e exportação em PDF."
          breadcrumb={[{ label: "Painel" }, { label: "Inteligência" }, { label: "Relatórios" }]}
          badge={<Badge variant="outline"><FileText aria-hidden className="size-3" /> PDF</Badge>}
        />
        <ReportsPanel initialReports={items} />
      </div>
    </PageTransition>
  );
}

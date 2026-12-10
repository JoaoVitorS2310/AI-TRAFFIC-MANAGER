import { NextResponse } from "next/server";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { checkRateLimit } from "@/server/lib/rate-limit";
import { getReport, readSnapshot } from "@/server/reports/service";
import { renderReportPdf } from "@/server/reports/pdf";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  // Renderização de PDF é CPU-bound: limita por organização.
  const rate = await checkRateLimit(`report-pdf:${tenant.organizationId}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas solicitações de PDF em pouco tempo. Aguarde antes de continuar." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const { id } = await params;
  const report = await getReport(tenant.organizationId, id);
  if (!report || report.status !== "GENERATED") {
    return NextResponse.json({ error: "Relatório não encontrado" }, { status: 404 });
  }

  const snapshot = readSnapshot(report.snapshotJson);
  if (!snapshot) return NextResponse.json({ error: "Snapshot inválido" }, { status: 500 });

  const organization = await prisma.organization.findUnique({
    where: { id: tenant.organizationId },
    select: { name: true },
  });

  try {
    const buffer = await renderReportPdf({
      snapshot,
      organizationName: organization?.name ?? "Organização",
      reportType: report.type,
    });

    const fileName = `relatorio-${report.type.toLowerCase()}-${snapshot.period.start}.pdf`;
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Falha ao renderizar PDF:", error);
    return NextResponse.json({ error: "Não foi possível gerar o PDF" }, { status: 500 });
  }
}

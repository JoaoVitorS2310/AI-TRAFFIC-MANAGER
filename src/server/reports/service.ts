import { prisma } from "@/server/db/prisma";
import type { ReportType } from "@/generated/prisma/enums";
import { buildReportSnapshot, type ReportSnapshot } from "./aggregate";

export async function generateReport(organizationId: string, type: ReportType) {
  const snapshot = await buildReportSnapshot(organizationId, type);

  const existing = await prisma.report.findFirst({
    where: {
      organizationId,
      adAccountId: null,
      type,
      periodStart: new Date(`${snapshot.period.start}T00:00:00.000Z`),
      periodEnd: new Date(`${snapshot.period.end}T00:00:00.000Z`),
    },
    select: { id: true },
  });

  const data = {
    snapshotJson: snapshot as unknown as never,
    status: "GENERATED" as const,
    completedAt: new Date(),
  };

  const report = existing
    ? await prisma.report.update({ where: { id: existing.id }, data })
    : await prisma.report.create({
        data: {
          organizationId,
          type,
          periodStart: new Date(`${snapshot.period.start}T00:00:00.000Z`),
          periodEnd: new Date(`${snapshot.period.end}T00:00:00.000Z`),
          ...data,
        },
      });

  return report;
}

export async function listReports(organizationId: string) {
  return prisma.report.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      id: true,
      type: true,
      status: true,
      periodStart: true,
      periodEnd: true,
      createdAt: true,
      snapshotJson: true,
    },
  });
}

export async function getReport(organizationId: string, reportId: string) {
  return prisma.report.findFirst({ where: { id: reportId, organizationId } });
}

export function readSnapshot(value: unknown): ReportSnapshot | null {
  if (!value || typeof value !== "object") return null;
  return value as ReportSnapshot;
}

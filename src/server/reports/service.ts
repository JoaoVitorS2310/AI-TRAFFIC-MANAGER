import { prisma } from "@/server/db/prisma";
import { getPlanLimits } from "@/lib/plans/limits";
import { effectivePlanCode } from "@/server/billing/subscriptions";
import type { ReportType } from "@/generated/prisma/enums";
import { buildReportSnapshot, type ReportSnapshot } from "./aggregate";

export class PlanLimitError extends Error {}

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

  if (!existing) {
    const subscription = await prisma.subscription.findUnique({
      where: { organizationId },
      select: { planCode: true, status: true, currentPeriodEnd: true },
    });
    const limits = getPlanLimits(effectivePlanCode(subscription));
    if (limits.maxReportsPerMonth !== null) {
      const now = new Date();
      const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const count = await prisma.report.count({
        where: { organizationId, createdAt: { gte: monthStart } },
      });
      if (count >= limits.maxReportsPerMonth) {
        throw new PlanLimitError(
          `Limite do plano: ${limits.maxReportsPerMonth} relatórios por mês. Relatórios ilimitados estão no Premium.`,
        );
      }
    }
  }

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

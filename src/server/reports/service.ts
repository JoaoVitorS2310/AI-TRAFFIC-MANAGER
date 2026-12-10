import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/server/db/prisma";
import { getServerEnv } from "@/lib/env";
import { getPlanLimits } from "@/lib/plans/limits";
import { effectivePlanCode } from "@/server/billing/subscriptions";
import { ReportType } from "@/generated/prisma/enums";
import type { Report } from "@/generated/prisma/client";
import { scheduledPeriodFor, buildReportSnapshot, type ReportSnapshot } from "./aggregate";

export class PlanLimitError extends Error {}

/** Autenticação compartilhada dos crons: somente Authorization: Bearer $CRON_SECRET. */
export function authorizedCronRequest(request: Request) {
  const configured = getServerEnv().CRON_SECRET;
  if (!configured) return false;
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return false;
  const provided = Buffer.from(match[1]);
  const expected = Buffer.from(configured);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

/** Chave única com sentinela: adAccountId nulo vira '' e passa a colidir no Postgres. */
const ORGANIZATION_SCOPE = "";

function whereFor(organizationId: string, type: ReportType, period: { start: Date; end: Date }) {
  return {
    Report_org_scope_type_period_key: {
      organizationId,
      adAccountScopeKey: ORGANIZATION_SCOPE,
      type,
      periodStart: period.start,
      periodEnd: period.end,
    },
  };
}

export type ReportPeriod = { start: Date; end: Date };

export async function generateReport(
  organizationId: string,
  type: ReportType,
  period?: ReportPeriod,
) {
  const scheduled = period ?? scheduledPeriodFor(type);
  const snapshot = await buildReportSnapshot(organizationId, type, scheduled);
  const data = {
    snapshotJson: snapshot as unknown as never,
    status: "GENERATED" as const,
    completedAt: new Date(),
  };

  const existing = await prisma.report.findUnique({
    where: whereFor(organizationId, type, scheduled),
    select: { id: true, status: true },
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

  // Upsert pela unique composta: execuções concorrentes do cron não duplicam o período.
  return prisma.report.upsert({
    where: whereFor(organizationId, type, scheduled),
    create: {
      organizationId,
      adAccountScopeKey: ORGANIZATION_SCOPE,
      type,
      periodStart: scheduled.start,
      periodEnd: scheduled.end,
      ...data,
    },
    update: data,
  });
}

/** Tipos cujo período já se encerrou e que ainda não têm snapshot GERADO. */
export async function dueReportTypes(
  organizationId: string,
  now = new Date(),
): Promise<ReportType[]> {
  const due: ReportType[] = [];
  for (const type of [ReportType.WEEKLY, ReportType.MONTHLY]) {
    const period = scheduledPeriodFor(type, now);
    if (period.end.getTime() >= now.getTime()) continue; // período ainda não fechou
    const report = await prisma.report.findUnique({
      where: whereFor(organizationId, type, period),
      select: { status: true },
    });
    if (!report || report.status === "FAILED" || report.status === "PENDING") due.push(type);
  }
  return due;
}

export type CronReportResult = {
  organizationId: string;
  type: ReportType;
  status: string;
  attempts: number;
};

export type CronReportSummary = {
  organizations: number;
  due: number;
  generated: number;
  failed: number;
  results: CronReportResult[];
};

async function withRetry<T>(task: () => Promise<T>, attempts: number): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
      }
    }
  }
  throw lastError;
}

/** Processa organizações em lotes, com retry por item e sumário determinístico. */
export async function runDueReports(options?: {
  now?: Date;
  organizationLimit?: number;
  batchSize?: number;
  retries?: number;
}): Promise<CronReportSummary> {
  const now = options?.now ?? new Date();
  const organizations = await prisma.organization.findMany({
    select: { id: true },
    orderBy: { id: "asc" },
    take: options?.organizationLimit ?? 500,
  });
  const batchSize = options?.batchSize ?? 25;
  const retries = options?.retries ?? 2;
  const summary: CronReportSummary = {
    organizations: organizations.length,
    due: 0,
    generated: 0,
    failed: 0,
    results: [],
  };

  for (let offset = 0; offset < organizations.length; offset += batchSize) {
    const batch = organizations.slice(offset, offset + batchSize);
    const tasks = await Promise.all(
      batch.map(async (organization) => ({
        organizationId: organization.id,
        types: await dueReportTypes(organization.id, now),
      })),
    );
    summary.due += tasks.reduce((total, task) => total + task.types.length, 0);

    const executions = tasks.flatMap((task) =>
      task.types.map((type) => async (): Promise<CronReportResult> => {
        let attempts = 0;
        try {
          const report: Report = await withRetry(() => {
            attempts++;
            return generateReport(task.organizationId, type, scheduledPeriodFor(type, now));
          }, retries);
          summary.generated++;
          return { organizationId: task.organizationId, type, status: report.status, attempts };
        } catch (error) {
          console.error(
            `Falha no relatório agendado ${task.organizationId}/${type} após ${attempts} tentativa(s):`,
            error,
          );
          summary.failed++;
          return { organizationId: task.organizationId, type, status: "FAILED", attempts };
        }
      }),
    );

    for (const execute of executions) {
      summary.results.push(await execute());
    }
  }

  return summary;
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

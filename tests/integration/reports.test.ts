import { afterAll, beforeAll, describe, expect, it } from "vitest";

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const { prisma } = await import("@/server/db/prisma");
const { generateReport, readSnapshot } = await import("@/server/reports/service");
const { renderReportPdf } = await import("@/server/reports/pdf");

describe("relatórios e exportação PDF", () => {
  let organizationId: string;

  beforeAll(async () => {
    const org = await prisma.organization.create({
      data: { name: "Org Relatório", slug: `org-relatorio-${suffix}` },
      select: { id: true },
    });
    organizationId = org.id;
    await prisma.clientFeedback.create({
      data: {
        organizationId,
        userId: (await prisma.user.create({
          data: { name: "Cliente", email: `feedback-${suffix}@example.com`, emailVerified: true },
          select: { id: true },
        })).id,
        content: "Recebo leads, mas poucos respondem no WhatsApp.",
      },
    });
  });

  afterAll(async () => {
    await prisma.organization.deleteMany({ where: { id: organizationId } });
    await prisma.user.deleteMany({ where: { email: `feedback-${suffix}@example.com` } });
    await prisma.$disconnect();
  });

  it("congela um snapshot com métricas, feedback e origem explícita", async () => {
    const report = await generateReport(organizationId, "WEEKLY");
    const snapshot = readSnapshot(report.snapshotJson);

    expect(report.status).toBe("GENERATED");
    expect(snapshot).not.toBeNull();
    expect(snapshot?.source).toBe("demo");
    expect(snapshot?.metrics.leads).toBeGreaterThan(0);
    expect(snapshot?.feedback[0].content).toContain("WhatsApp");
  });

  it("gera um PDF válido com acentos em português", async () => {
    const report = await generateReport(organizationId, "MONTHLY");
    const snapshot = readSnapshot(report.snapshotJson)!;
    const buffer = await renderReportPdf({
      snapshot,
      organizationName: "Org Relatório",
      reportType: "MONTHLY",
    });

    expect(buffer.length).toBeGreaterThan(1000);
    expect(buffer.subarray(0, 4).toString()).toBe("%PDF");
  });
});

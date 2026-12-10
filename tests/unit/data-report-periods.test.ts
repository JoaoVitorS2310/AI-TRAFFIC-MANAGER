import { describe, expect, it } from "vitest";
import { scheduledPeriodFor } from "@/server/reports/aggregate";

const iso = (date: Date) => date.toISOString();

describe("períodos canônicos dos relatórios", () => {
  it("semanal cobre a última semana completa (segunda a domingo)", () => {
    const { start, end } = scheduledPeriodFor("WEEKLY", new Date("2026-12-10T12:00:00.000Z"));
    expect(iso(start)).toBe("2026-12-07T00:00:00.000Z");
    expect(iso(end)).toBe("2026-12-13T23:59:59.999Z");
  });

  it("semanal ainda não vence no domingo", () => {
    const { end } = scheduledPeriodFor("WEEKLY", new Date("2026-12-13T10:00:00.000Z"));
    expect(end.getTime()).toBeGreaterThan(new Date("2026-12-13T10:00:00.000Z").getTime());
  });

  it("mensal cobre o mês anterior", () => {
    const { start, end } = scheduledPeriodFor("MONTHLY", new Date("2026-12-10T12:00:00.000Z"));
    expect(iso(start)).toBe("2026-11-01T00:00:00.000Z");
    expect(iso(end)).toBe("2026-11-30T23:59:59.999Z");
  });
});

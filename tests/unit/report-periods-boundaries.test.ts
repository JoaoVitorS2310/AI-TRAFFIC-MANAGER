import { describe, expect, it } from "vitest";
import { scheduledPeriodFor } from "@/server/reports/aggregate";

const iso = (date: Date) => date.toISOString();

describe("scheduledPeriodFor - bordas do período semanal", () => {
  it("na segunda-feira começa a semana no próprio dia", () => {
    const { start, end } = scheduledPeriodFor(
      "WEEKLY",
      new Date("2026-12-07T00:00:00.000Z"),
    );
    expect(iso(start)).toBe("2026-12-07T00:00:00.000Z");
    expect(iso(end)).toBe("2026-12-13T23:59:59.999Z");
  });

  it("no domingo ainda fecha a semana corrente", () => {
    const { start, end } = scheduledPeriodFor(
      "WEEKLY",
      new Date("2026-12-13T23:59:59.999Z"),
    );
    expect(iso(start)).toBe("2026-12-07T00:00:00.000Z");
    expect(iso(end)).toBe("2026-12-13T23:59:59.999Z");
  });

  it("ignora a hora do dia ao calcular o período", () => {
    const morning = scheduledPeriodFor("WEEKLY", new Date("2026-12-10T01:00:00.000Z"));
    const night = scheduledPeriodFor("WEEKLY", new Date("2026-12-10T23:00:00.000Z"));

    expect(iso(morning.start)).toBe(iso(night.start));
    expect(iso(morning.end)).toBe(iso(night.end));
  });

  it("atravessa a virada do ano", () => {
    const { start, end } = scheduledPeriodFor(
      "WEEKLY",
      new Date("2026-12-31T12:00:00.000Z"),
    );
    expect(iso(start)).toBe("2026-12-28T00:00:00.000Z");
    expect(iso(end)).toBe("2027-01-03T23:59:59.999Z");
  });
});

describe("scheduledPeriodFor - bordas do período mensal", () => {
  it("em janeiro volta para dezembro do ano anterior", () => {
    const { start, end } = scheduledPeriodFor(
      "MONTHLY",
      new Date("2026-01-15T12:00:00.000Z"),
    );
    expect(iso(start)).toBe("2025-12-01T00:00:00.000Z");
    expect(iso(end)).toBe("2025-12-31T23:59:59.999Z");
  });

  it("cobre fevereiro inteiro em ano bissexto", () => {
    const { start, end } = scheduledPeriodFor(
      "MONTHLY",
      new Date("2024-03-10T12:00:00.000Z"),
    );
    expect(iso(start)).toBe("2024-02-01T00:00:00.000Z");
    expect(iso(end)).toBe("2024-02-29T23:59:59.999Z");
  });

  it("cobre fevereiro de ano comum", () => {
    const { start, end } = scheduledPeriodFor(
      "MONTHLY",
      new Date("2025-03-10T12:00:00.000Z"),
    );
    expect(iso(start)).toBe("2025-02-01T00:00:00.000Z");
    expect(iso(end)).toBe("2025-02-28T23:59:59.999Z");
  });

  it("no primeiro dia do mês já reporta o mês anterior completo", () => {
    const { start, end } = scheduledPeriodFor(
      "MONTHLY",
      new Date("2026-12-01T00:00:00.000Z"),
    );
    expect(iso(start)).toBe("2026-11-01T00:00:00.000Z");
    expect(iso(end)).toBe("2026-11-30T23:59:59.999Z");
  });
});

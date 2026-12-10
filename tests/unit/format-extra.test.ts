import { describe, expect, it } from "vitest";
import { formatCents, formatDate, formatNumber, formatPercent } from "@/lib/format";

const normalize = (value: string) => value.replace(/\u00a0/g, " ");

describe("formatCents - bordas", () => {
  it("formata zero e valores negativos", () => {
    expect(normalize(formatCents(0))).toBe("R$ 0,00");
    expect(normalize(formatCents(-1))).toBe("-R$ 0,01");
    expect(normalize(formatCents(-123456))).toBe("-R$ 1.234,56");
  });

  it("arredonda centavos fracionários", () => {
    expect(normalize(formatCents(123456.5))).toBe("R$ 1.234,57");
  });
});

describe("formatNumber - bordas", () => {
  it("formata zero, negativos e arredonda sem casas decimais", () => {
    expect(formatNumber(0)).toBe("0");
    expect(formatNumber(-12500)).toBe("-12.500");
    expect(formatNumber(12500.5)).toBe("12.501");
    expect(formatNumber(12500.4)).toBe("12.500");
  });
});

describe("formatPercent - bordas", () => {
  it("formata zero e negativos", () => {
    expect(formatPercent(0)).toBe("0,00%");
    expect(formatPercent(-0.1234)).toBe("-12,34%");
  });

  it("respeita a quantidade de casas e arredonda", () => {
    expect(formatPercent(0.12345, 0)).toBe("12%");
    expect(formatPercent(0.12345, 4)).toBe("12,3450%");
    expect(formatPercent(0.005)).toBe("0,50%");
  });
});

describe("formatDate - bordas", () => {
  it("formata Date no padrão curto brasileiro", () => {
    expect(formatDate(new Date(2026, 11, 10, 12))).toBe("10/12/2026");
    expect(formatDate(new Date(2026, 0, 1, 12))).toBe("01/01/2026");
  });

  it("aceita data em string", () => {
    expect(formatDate("2026-12-10T12:00:00")).toBe("10/12/2026");
  });
});

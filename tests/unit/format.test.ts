import { describe, expect, it } from "vitest";
import { formatCents, formatNumber, formatPercent } from "@/lib/format";

const normalize = (value: string) => value.replace(/\u00a0/g, " ");

describe("formatadores pt-BR", () => {
  it("converte centavos em moeda brasileira", () => {
    expect(normalize(formatCents(123456))).toBe("R$ 1.234,56");
  });

  it("formata inteiros com separador de milhar", () => {
    expect(formatNumber(12500)).toBe("12.500");
  });

  it("formata percentual com vírgula decimal", () => {
    expect(formatPercent(0.1234)).toBe("12,34%");
  });
});

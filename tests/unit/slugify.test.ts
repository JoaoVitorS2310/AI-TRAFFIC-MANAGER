import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/slugify";

describe("slugify", () => {
  it("remove acentos e normaliza separadores", () => {
    expect(slugify("Clínica São João")).toBe("clinica-sao-joao");
  });

  it("remove caracteres especiais e limita o tamanho", () => {
    expect(slugify('A"B@C')).toBe("a-b-c");
    expect(slugify("a".repeat(80))).toHaveLength(48);
  });
});

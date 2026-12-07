import { describe, expect, it } from "vitest";
import { hasPermission, isRole } from "@/server/auth/permissions";

describe("matriz de permissões", () => {
  it("nega permissão a papéis desconhecidos", () => {
    expect(isRole("superuser")).toBe(false);
    expect(hasPermission("superuser", "MEMBER_INVITE")).toBe(false);
  });

  it("permite leitura de campanhas a viewer", () => {
    expect(hasPermission("viewer", "CAMPAIGN_READ")).toBe(true);
    expect(hasPermission("viewer", "MEMBER_INVITE")).toBe(false);
  });

  it("reserva aprovação de propostas a owner e admin", () => {
    expect(hasPermission("owner", "PROPOSAL_APPROVE")).toBe(true);
    expect(hasPermission("admin", "PROPOSAL_APPROVE")).toBe(true);
    expect(hasPermission("member", "PROPOSAL_APPROVE")).toBe(false);
  });

  it("reserva cobrança a owner", () => {
    expect(hasPermission("owner", "BILLING_MANAGE")).toBe(true);
    expect(hasPermission("admin", "BILLING_MANAGE")).toBe(false);
  });
});

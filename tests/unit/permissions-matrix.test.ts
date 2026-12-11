import { describe, expect, it } from "vitest";
import {
  PERMISSIONS,
  ROLES,
  hasPermission,
  isRole,
  type Permission,
  type Role,
} from "@/server/auth/permissions";

/**
 * Matriz esperada escrita de forma independente da implementação:
 * alterar PERMISSIONS sem querer quebra este teste.
 */
const EXPECTED: Record<Role, Record<Permission, boolean>> = {
  owner: {
    ORGANIZATION_UPDATE: true,
    MEMBER_INVITE: true,
    MEMBER_REMOVE: true,
    BILLING_MANAGE: true,
    INTEGRATION_CONNECT: true,
    CAMPAIGN_READ: true,
    CREATIVE_UPLOAD: true,
    CREATIVE_READ: true,
    AI_READ: true,
    CHAT_WRITE: true,
    WHATSAPP_MANAGE: true,
    PROPOSAL_APPROVE: true,
    REPORT_READ: true,
  },
  admin: {
    ORGANIZATION_UPDATE: true,
    MEMBER_INVITE: true,
    MEMBER_REMOVE: false,
    BILLING_MANAGE: false,
    INTEGRATION_CONNECT: true,
    CAMPAIGN_READ: true,
    CREATIVE_UPLOAD: true,
    CREATIVE_READ: true,
    AI_READ: true,
    CHAT_WRITE: true,
    WHATSAPP_MANAGE: true,
    PROPOSAL_APPROVE: true,
    REPORT_READ: true,
  },
  member: {
    ORGANIZATION_UPDATE: false,
    MEMBER_INVITE: false,
    MEMBER_REMOVE: false,
    BILLING_MANAGE: false,
    INTEGRATION_CONNECT: false,
    CAMPAIGN_READ: true,
    CREATIVE_UPLOAD: true,
    CREATIVE_READ: true,
    AI_READ: true,
    CHAT_WRITE: true,
    WHATSAPP_MANAGE: false,
    PROPOSAL_APPROVE: false,
    REPORT_READ: true,
  },
  viewer: {
    ORGANIZATION_UPDATE: false,
    MEMBER_INVITE: false,
    MEMBER_REMOVE: false,
    BILLING_MANAGE: false,
    INTEGRATION_CONNECT: false,
    CAMPAIGN_READ: true,
    CREATIVE_UPLOAD: false,
    CREATIVE_READ: true,
    AI_READ: true,
    CHAT_WRITE: false,
    WHATSAPP_MANAGE: false,
    PROPOSAL_APPROVE: false,
    REPORT_READ: true,
  },
};

const permissions = Object.keys(PERMISSIONS) as Permission[];

describe("matriz completa de permissões", () => {
  it("reconhece exatamente os quatro papéis válidos", () => {
    expect([...ROLES]).toEqual(["owner", "admin", "member", "viewer"]);
    for (const role of ROLES) {
      expect(isRole(role), role).toBe(true);
    }
    for (const value of ["", "Owner", "superuser", "anonymous", " member"]) {
      expect(isRole(value), value).toBe(false);
    }
  });

  it("aplica a matriz esperada para todos os papéis e permissões", () => {
    const divergences: string[] = [];
    for (const role of ROLES) {
      for (const permission of permissions) {
        const expected = EXPECTED[role][permission];
        const actual = hasPermission(role, permission);
        if (actual !== expected) {
          divergences.push(`${role} × ${permission}: esperado ${expected}, obtido ${actual}`);
        }
      }
    }
    expect(divergences).toEqual([]);
  });

  it("nega todas as permissões para papel desconhecido", () => {
    for (const permission of permissions) {
      expect(hasPermission("superuser", permission), permission).toBe(false);
    }
  });

  it("reserva remoção de membros e cobrança ao owner", () => {
    for (const role of ROLES) {
      expect(hasPermission(role, "MEMBER_REMOVE"), role).toBe(role === "owner");
      expect(hasPermission(role, "BILLING_MANAGE"), role).toBe(role === "owner");
    }
  });
});

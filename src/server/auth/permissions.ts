export const ROLES = ["owner", "admin", "member", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = {
  ORGANIZATION_UPDATE: ["owner", "admin"],
  MEMBER_INVITE: ["owner", "admin"],
  MEMBER_REMOVE: ["owner"],
  BILLING_MANAGE: ["owner"],
  INTEGRATION_CONNECT: ["owner", "admin"],
  CAMPAIGN_READ: ["owner", "admin", "member", "viewer"],
  CREATIVE_UPLOAD: ["owner", "admin", "member"],
  CREATIVE_READ: ["owner", "admin", "member", "viewer"],
  AI_READ: ["owner", "admin", "member", "viewer"],
  CHAT_WRITE: ["owner", "admin", "member"],
  WHATSAPP_MANAGE: ["owner", "admin"],
  PROPOSAL_APPROVE: ["owner", "admin"],
  REPORT_READ: ["owner", "admin", "member", "viewer"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

/** Nega por padrão: papel desconhecido nunca ganha acesso. */
export function hasPermission(role: string, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly string[]).includes(role);
}

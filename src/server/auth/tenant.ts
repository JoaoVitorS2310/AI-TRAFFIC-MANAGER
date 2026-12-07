import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { prisma } from "@/server/db/prisma";
import { hasPermission, type Permission, type Role } from "./permissions";

export type TenantContext = {
  userId: string;
  userEmail: string;
  userName: string;
  organizationId: string;
  organizationName: string;
  role: string;
};

/** Verifica membership no banco: a sessão sozinha não autoriza acesso a dados. */
export async function getMembership(organizationId: string, userId: string) {
  return prisma.member.findUnique({
    where: {
      organizationId_userId: { organizationId, userId },
    },
    select: { id: true, role: true, organization: { select: { id: true, name: true } } },
  });
}

export async function requireTenant(): Promise<TenantContext> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const organizationId = session.session.activeOrganizationId;
  if (!organizationId) redirect("/boas-vindas");

  const membership = await getMembership(organizationId, session.user.id);
  if (!membership) redirect("/boas-vindas");

  return {
    userId: session.user.id,
    userEmail: session.user.email,
    userName: session.user.name,
    organizationId,
    organizationName: membership.organization.name,
    role: membership.role,
  };
}

/** Versão para Route Handlers: retorna null em vez de redirecionar. */
export async function getTenantFromRequest(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return null;

  const organizationId = session.session.activeOrganizationId;
  if (!organizationId) return null;

  const membership = await getMembership(organizationId, session.user.id);
  if (!membership) return null;

  return {
    userId: session.user.id,
    userEmail: session.user.email,
    organizationId,
    organizationName: membership.organization.name,
    role: membership.role,
  };
}

/** Para ações sensíveis: lança em vez de redirecionar (uso em API/server actions). */
export async function requirePermission(organizationId: string, userId: string, permission: Permission) {
  const membership = await getMembership(organizationId, userId);
  if (!membership || !hasPermission(membership.role, permission)) {
    throw new Error("Acesso negado: permissão insuficiente nesta organização");
  }
  return membership.role as Role;
}

import { NextResponse } from "next/server";
import { getTenantFromRequest, requirePermission } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";

/** LGPD — direito ao apagamento: apaga os dados da organização ativa em uma única transação. */
export async function DELETE(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  // Operação destrutiva e irreversível: somente o owner da organização.
  try {
    await requirePermission(tenant.organizationId, tenant.userId, "BILLING_MANAGE");
  } catch {
    return NextResponse.json({ error: "Permissão insuficiente" }, { status: 403 });
  }

  const organizationId = tenant.organizationId;
  const userId = tenant.userId;
  const userEmail = tenant.userEmail;

  const userDeleted = await prisma.$transaction(async (tx) => {
    await tx.chatMessage.deleteMany({ where: { organizationId } });
    await tx.chatConversation.deleteMany({ where: { organizationId } });
    await tx.clientFeedback.deleteMany({ where: { organizationId } });
    await tx.optimizationProposal.deleteMany({ where: { organizationId } });
    await tx.aIInsight.deleteMany({ where: { organizationId } });
    await tx.report.deleteMany({ where: { organizationId } });
    await tx.auditLog.deleteMany({ where: { organizationId } });
    await tx.creativeAsset.deleteMany({ where: { organizationId } });
    await tx.metricDaily.deleteMany({ where: { organizationId } });
    await tx.geoMetricDaily.deleteMany({ where: { organizationId } });
    await tx.ad.deleteMany({ where: { organizationId } });
    await tx.adSet.deleteMany({ where: { organizationId } });
    await tx.campaign.deleteMany({ where: { organizationId } });
    await tx.adAccount.deleteMany({ where: { organizationId } });
    await tx.metaConnection.deleteMany({ where: { organizationId } });
    await tx.subscription.deleteMany({ where: { organizationId } });
    await tx.companyProfile.deleteMany({ where: { organizationId } });
    await tx.session.updateMany({
      where: { activeOrganizationId: organizationId },
      data: { activeOrganizationId: null },
    });
    await tx.invitation.deleteMany({ where: { organizationId } });
    await tx.member.deleteMany({ where: { organizationId } });
    await tx.organization.delete({ where: { id: organizationId } });

    // Apaga o usuário somente se não pertencer a outra organização.
    const remaining = await tx.member.count({ where: { userId } });
    if (remaining > 0) return false;
    await tx.verification.deleteMany({ where: { identifier: userEmail } });
    await tx.user.delete({ where: { id: userId } });
    return true;
  }, { timeout: 30_000 });

  return NextResponse.json({ ok: true, userDeleted });
}

import { NextResponse } from "next/server";
import { getTenantFromRequest } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { checkRateLimit } from "@/server/lib/rate-limit";

/**
 * LGPD — direito à portabilidade: exporta os dados da organização ativa.
 * Nunca inclui tokens cifrados da Meta, sessões nem credenciais de login.
 */
export async function GET(request: Request) {
  const tenant = await getTenantFromRequest(request);
  if (!tenant) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  // Export completo da organização: consulta pesada, limite conservador por usuário.
  const rate = await checkRateLimit(`data-export:${tenant.organizationId}:${tenant.userId}`, 5, 60 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Muitas exportações em pouco tempo. Aguarde antes de continuar." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const organizationId = tenant.organizationId;
  const [organization, user, conversations, messages, feedbacks, insights, proposals, reports, auditLogs, assets, campaignPlans, creativeEdits, creditTransactions, whatsapp] =
    await Promise.all([
      prisma.organization.findUnique({
        where: { id: organizationId },
        select: {
          id: true,
          name: true,
          slug: true,
          logo: true,
          metadata: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.user.findUnique({
        where: { id: tenant.userId },
        select: {
          id: true,
          name: true,
          email: true,
          emailVerified: true,
          image: true,
          createdAt: true,
        },
      }),
      prisma.chatConversation.findMany({
        where: { organizationId },
        orderBy: { createdAt: "asc" },
        select: { id: true, userId: true, title: true, createdAt: true, updatedAt: true },
      }),
      prisma.chatMessage.findMany({
        where: { organizationId },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          conversationId: true,
          role: true,
          content: true,
          contextJson: true,
          createdAt: true,
        },
      }),
      prisma.clientFeedback.findMany({
        where: { organizationId },
        select: { id: true, userId: true, conversationId: true, content: true, sentiment: true, createdAt: true },
      }),
      prisma.aIInsight.findMany({
        where: { organizationId },
        select: {
          id: true,
          type: true,
          severity: true,
          title: true,
          description: true,
          evidenceJson: true,
          recommendationJson: true,
          status: true,
          createdAt: true,
          resolvedAt: true,
        },
      }),
      prisma.optimizationProposal.findMany({
        where: { organizationId },
        select: {
          id: true,
          actionType: true,
          targetType: true,
          targetMetaId: true,
          reason: true,
          expectedImpact: true,
          status: true,
          createdAt: true,
          decidedAt: true,
          appliedAt: true,
          failureReason: true,
        },
      }),
      prisma.report.findMany({
        where: { organizationId },
        select: {
          id: true,
          type: true,
          periodStart: true,
          periodEnd: true,
          status: true,
          snapshotJson: true,
          createdAt: true,
          completedAt: true,
        },
      }),
      prisma.auditLog.findMany({
        where: { organizationId },
        select: {
          id: true,
          actorUserId: true,
          action: true,
          entityType: true,
          entityId: true,
          beforeJson: true,
          afterJson: true,
          success: true,
          error: true,
          createdAt: true,
        },
      }),
      prisma.creativeAsset.findMany({
        where: { organizationId },
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          size: true,
          createdAt: true,
        },
      }),
      prisma.campaignPlan.findMany({
        where: { organizationId },
        select: {
          id: true,
          answersJson: true,
          previewJson: true,
          status: true,
          dailyBudgetCents: true,
          createdAt: true,
          approvedAt: true,
          publishedAt: true,
          activatedAt: true,
        },
      }),
      prisma.creativeEditPlan.findMany({
        where: { organizationId },
        select: {
          id: true,
          assetId: true,
          planJson: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.creditTransaction.findMany({
        where: { organizationId },
        select: {
          id: true,
          amountCents: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.whatsAppOptIn.findUnique({
        where: { organizationId },
        select: {
          // Nunca exportar o hash de verificação.
          status: true,
          createdAt: true,
        },
      }),
    ]);

  if (!organization) return NextResponse.json({ error: "Organização não encontrada" }, { status: 404 });

  const members = await prisma.member.findMany({
    where: { organizationId },
    select: {
      id: true,
      role: true,
      createdAt: true,
      user: { select: { id: true, name: true, email: true } },
    },
  });

  const payload = {
    exportedAt: new Date().toISOString(),
    user,
    organization,
    members,
    conversations,
    messages,
    feedbacks,
    insights,
    proposals,
    reports,
    auditLogs,
    assets,
    campaignPlans,
    creativeEdits,
    creditTransactions,
    whatsapp: whatsapp
      ? { status: whatsapp.status, createdAt: whatsapp.createdAt, phone: "mascarado" }
      : null,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="dados-${organizationId}-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

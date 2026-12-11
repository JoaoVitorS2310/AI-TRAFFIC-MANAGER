import { NextResponse } from "next/server";
import { getPlanLimits } from "@/lib/plans/limits";
import { effectivePlanCode } from "@/server/billing/subscriptions";
import { prisma } from "@/server/db/prisma";
import { authorizedCronRequest } from "@/server/reports/service";

const DAY_MS = 86_400_000;
/** Auditoria é retida por um ano mesmo nos planos com histórico de chat ilimitado. */
const AUDIT_RETENTION_DAYS = 365;

export type RetentionSummary = {
  organizations: number;
  skippedUnlimited: number;
  chatMessagesDeleted: number;
  conversationsDeleted: number;
  auditLogsDeleted: number;
  expiredWhatsappOptInsDeleted: number;
  errors: Array<{ organizationId: string; error: string }>;
};

/** Expurgo real de mensagens antigas conforme o plano + política de auditoria. */
export async function runRetention(now = new Date()): Promise<RetentionSummary> {
  const organizations = await prisma.organization.findMany({
    select: {
      id: true,
      subscription: { select: { planCode: true, status: true, currentPeriodEnd: true } },
    },
    orderBy: { id: "asc" },
    take: 500,
  });

  const summary: RetentionSummary = {
    organizations: organizations.length,
    skippedUnlimited: 0,
    chatMessagesDeleted: 0,
    conversationsDeleted: 0,
    auditLogsDeleted: 0,
    expiredWhatsappOptInsDeleted: 0,
    errors: [],
  };

  for (let offset = 0; offset < organizations.length; offset += 25) {
    const batch = organizations.slice(offset, offset + 25);
    const results = await Promise.allSettled(
      batch.map(async (organization) => {
        const retentionDays = getPlanLimits(effectivePlanCode(organization.subscription)).chatHistoryRetentionDays;
        if (retentionDays === null) return { skipped: true, messages: 0, conversations: 0 };
        const cutoff = new Date(now.getTime() - retentionDays * DAY_MS);
        const messages = await prisma.chatMessage.deleteMany({
          where: { organizationId: organization.id, createdAt: { lt: cutoff } },
        });
        const conversations = await prisma.chatConversation.deleteMany({
          where: {
            organizationId: organization.id,
            updatedAt: { lt: cutoff },
            messages: { none: {} },
          },
        });
        return { skipped: false, messages: messages.count, conversations: conversations.count };
      }),
    );

    results.forEach((result, index) => {
      if (result.status === "rejected") {
        summary.errors.push({
          organizationId: batch[index].id,
          error: result.reason instanceof Error ? result.reason.message : "Falha desconhecida",
        });
        return;
      }
      if (result.value.skipped) summary.skippedUnlimited++;
      summary.chatMessagesDeleted += result.value.messages;
      summary.conversationsDeleted += result.value.conversations;
    });
  }

  const auditCutoff = new Date(now.getTime() - AUDIT_RETENTION_DAYS * DAY_MS);
  const audit = await prisma.auditLog.deleteMany({ where: { createdAt: { lt: auditCutoff } } });
  summary.auditLogsDeleted = audit.count;

  const whatsapp = await prisma.whatsAppOptIn.deleteMany({
    where: {
      createdAt: { lt: auditCutoff },
      status: { not: "VERIFIED" },
    },
  });
  summary.expiredWhatsappOptInsDeleted = whatsapp.count;
  return summary;
}

/** Agendar diariamente via scheduler externo: POST com Authorization: Bearer $CRON_SECRET. */
export async function POST(request: Request) {
  if (!authorizedCronRequest(request)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  try {
    const summary = await runRetention();
    return NextResponse.json({ ok: true, ...summary });
  } catch (error) {
    console.error("Falha no cron de retenção:", error);
    return NextResponse.json({ error: "Não foi possível executar a retenção" }, { status: 500 });
  }
}

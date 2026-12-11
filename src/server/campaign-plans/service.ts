import { getServerEnv } from "@/lib/env";
import { prisma } from "@/server/db/prisma";
import { writeAudit } from "@/server/api/guards";
import { friendlyErrorMessage } from "@/server/ai/resilience";
import { graphPost } from "@/server/integrations/meta/client";
import { decryptToken } from "@/server/integrations/meta/crypto";
import { getActiveConnection } from "@/server/integrations/meta/oauth";
import type { CampaignAnswers } from "./preview";
import { budgetTextToCents, buildCampaignPreview, campaignNameFor, metaObjectiveFor } from "./preview";

const BLOCKED_MESSAGE = "Publicação indisponível: conecte a Meta com permissão de gerenciamento e libere a execução.";
const ACTIVATE_BLOCKED_MESSAGE = "Ativação indisponível: conecte a Meta com permissão de gerenciamento e libere a execução.";

export async function createCampaignPlan(organizationId: string, userId: string, answers: CampaignAnswers) {
  const preview = buildCampaignPreview(answers);
  const monthlyBudgetCents = budgetTextToCents(answers.budget);
  const plan = await prisma.campaignPlan.create({
    data: {
      organizationId,
      status: "DRAFT",
      answersJson: answers as never,
      previewJson: preview as never,
      monthlyBudgetCents,
      dailyBudgetCents: monthlyBudgetCents === null ? null : Math.round(monthlyBudgetCents / 30),
    },
  });
  await writeAudit({
    organizationId,
    actorUserId: userId,
    action: "CAMPAIGN_PLAN_CREATED",
    entityType: "CampaignPlan",
    entityId: plan.id,
    after: { status: "DRAFT" },
  });
  return plan;
}

export function listCampaignPlans(organizationId: string) {
  return prisma.campaignPlan.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
  });
}

export function findCampaignPlan(organizationId: string, id: string) {
  return prisma.campaignPlan.findFirst({ where: { id, organizationId } });
}

type Action = "approve" | "reject" | "publish" | "activate" | "cancel";

export type PlanActionResult =
  | { ok: true; plan: Awaited<ReturnType<typeof findCampaignPlan>>; status: number }
  | { ok: false; status: number; error: string; blocked?: boolean };

const result = (error: string, status: number, blocked = false): PlanActionResult => ({
  ok: false,
  error,
  status,
  blocked,
});

type Runtime = {
  reason: string | null;
  accessToken: string | null;
  /** ID interno (FK do banco), usado apenas em relações locais. */
  adAccountId: string | null;
  /** ID da conta de anúncios da Meta (act_...), usado na Graph API. */
  metaAccountId: string | null;
};

/** Checagem de prontidão antes de QUALQUER chamada de escrita à Graph API. */
async function publishingRuntime(organizationId: string): Promise<Runtime> {
  if (getServerEnv().OPTIMIZATION_EXECUTION_ENABLED !== "true") {
    return { reason: "Execução de campanhas desabilitada (OPTIMIZATION_EXECUTION_ENABLED)", accessToken: null, adAccountId: null, metaAccountId: null };
  }

  const connection = await getActiveConnection(organizationId);
  if (!connection || !connection.scopes.includes("ads_management")) {
    return { reason: "Sem conexão Meta ativa com escopo ads_management", accessToken: null, adAccountId: null, metaAccountId: null };
  }
  if (!getServerEnv().TOKEN_ENCRYPTION_KEY) {
    return { reason: "Chave de criptografia do token Meta não configurada", accessToken: null, adAccountId: null, metaAccountId: null };
  }

  const adAccount = await prisma.adAccount.findFirst({
    where: { organizationId, status: "ACTIVE" },
    orderBy: { connectedAt: "desc" },
  });
  if (!adAccount) {
    return { reason: "Nenhuma conta de anúncios ativa conectada", accessToken: null, adAccountId: null, metaAccountId: null };
  }

  try {
    return {
      reason: null,
      accessToken: decryptToken(connection.encryptedAccessToken),
      adAccountId: adAccount.id,
      metaAccountId: adAccount.metaAccountId,
    };
  } catch {
    return { reason: "Token Meta inválido ou não descriptografável", accessToken: null, adAccountId: null, metaAccountId: null };
  }
}

async function recordBlock(
  organizationId: string,
  userId: string,
  planId: string,
  action: string,
  reason: string,
) {
  await writeAudit({
    organizationId,
    actorUserId: userId,
    action,
    entityType: "CampaignPlan",
    entityId: planId,
    after: { reason },
  });
}

export async function applyCampaignPlanAction(
  organizationId: string,
  userId: string,
  planId: string,
  action: Action,
  confirmPhrase: string | undefined,
): Promise<PlanActionResult> {
  const plan = await findCampaignPlan(organizationId, planId);
  if (!plan) return result("Plano não encontrado", 404);

  if (action === "approve") {
    if (plan.status !== "DRAFT") return result("Apenas rascunhos podem ser aprovados", 409);
    if (confirmPhrase?.trim() !== "APROVO") return result("Confirme com a frase APROVO", 400);

      const updated = await prisma.$transaction(async (tx) => {
        const claimed = await tx.campaignPlan.updateMany({
          where: { id: plan.id, status: "DRAFT" },
          data: { status: "APPROVED", approvalUserId: userId, approvedAt: new Date(), blockedReason: null },
        });
        if (claimed.count !== 1) return null;
        await tx.auditLog.create({
          data: {
            organizationId,
            actorUserId: userId,
            action: "CAMPAIGN_PLAN_APPROVED",
            entityType: "CampaignPlan",
            entityId: plan.id,
            beforeJson: { status: plan.status } as never,
            afterJson: { status: "APPROVED" } as never,
            success: true,
          },
        });
        return true;
      });
      if (!updated) return result("Este plano já foi decidido por outra pessoa", 409);
      return { ok: true, plan: await findCampaignPlan(organizationId, planId), status: 200 };
    }

  if (action === "reject" || action === "cancel") {
    if (["PUBLISHED_PAUSED", "ACTIVATED", "REJECTED", "CANCELED"].includes(plan.status)) {
      return result("Este plano não pode mais ser rejeitado ou cancelado", 409);
    }
    const status = action === "reject" ? "REJECTED" : "CANCELED";
    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.campaignPlan.update({
        where: { id: plan.id },
        data: { status, canceledAt: action === "cancel" ? new Date() : null, blockedReason: null },
      });
      await tx.auditLog.create({
        data: {
          organizationId,
          actorUserId: userId,
          action: action === "reject" ? "CAMPAIGN_PLAN_REJECTED" : "CAMPAIGN_PLAN_CANCELED",
          entityType: "CampaignPlan",
          entityId: plan.id,
          beforeJson: { status: plan.status } as never,
          afterJson: { status } as never,
          success: true,
        },
      });
      return next;
    });
    return { ok: true, plan: updated, status: 200 };
  }

  // Publicação e ativação exigem estado válido antes de qualquer checagem externa.
  if (action === "publish") {
    if (plan.status !== "APPROVED") return result("O plano precisa ser aprovado antes da publicação", 409);
    if (confirmPhrase?.trim() !== "PUBLICAR") return result("Confirme com a frase PUBLICAR", 400);
  } else {
    if (plan.status !== "PUBLISHED_PAUSED" || !plan.metaCampaignId) {
      return result("A campanha precisa estar publicada e pausada antes da ativação", 409);
    }
    if (confirmPhrase?.trim() !== "ATIVAR") return result("Confirme com a frase ATIVAR", 400);
  }

  const runtime = await publishingRuntime(organizationId);
  const blockAction = action === "publish" ? "CAMPAIGN_PUBLISH_BLOCKED" : "CAMPAIGN_ACTIVATE_BLOCKED";
  const blockMessage = action === "publish" ? BLOCKED_MESSAGE : ACTIVATE_BLOCKED_MESSAGE;

  if (runtime.reason || !runtime.accessToken || !runtime.adAccountId || !runtime.metaAccountId) {
    await recordBlock(organizationId, userId, plan.id, blockAction, runtime.reason ?? "Credenciais indisponíveis");
    await prisma.campaignPlan.update({
      where: { id: plan.id },
      data: { blockedReason: runtime.reason ?? "Credenciais indisponíveis" },
    });
    return { ok: false, status: 403, error: blockMessage, blocked: true };
  }

  // Trava otimista: duas abas/dispositivos não podem criar campanhas repetidas.
  const claimFrom = action === "publish" ? "APPROVED" : "PUBLISHED_PAUSED";
  const inFlight = action === "publish" ? "PUBLISHING" : "ACTIVATING";
  const claimed = await prisma.campaignPlan.updateMany({
    where: { id: plan.id, status: claimFrom },
    data: { status: inFlight, blockedReason: null },
  });
  if (claimed.count !== 1) return result("Outra ação já está em andamento neste plano", 409);

  if (action === "publish") {
    const answers = plan.answersJson as CampaignAnswers;
    const objective = metaObjectiveFor(answers);
    if (!objective) {
      await recordBlock(organizationId, userId, plan.id, "CAMPAIGN_PUBLISH_BLOCKED", "Objetivo informado não mapeado para a Meta");
      return result("Não foi possível mapear o objetivo informado para a Meta", 400, true);
    }

    const body: Record<string, string | number> = {
      name: campaignNameFor(answers),
      objective,
      special_ad_categories: "[]",
      buying_type: "AUCTION",
      status: "PAUSED",
    };
    if (plan.dailyBudgetCents !== null) body.daily_budget = String(plan.dailyBudgetCents);

    try {
      // Escrita não idempotente: graphPost não faz retry automaticamente.
      const response = await graphPost<{ id?: string }>(
        `/${runtime.metaAccountId}/campaigns`,
        runtime.accessToken,
        body,
      );
      if (!response.id) throw new Error("A Meta não devolveu o ID da campanha criada");

      const updated = await prisma.$transaction(async (tx) => {
        const next = await tx.campaignPlan.update({
          where: { id: plan.id },
          data: {
            status: "PUBLISHED_PAUSED",
            metaCampaignId: response.id ?? null,
            adAccountId: runtime.adAccountId,
            publishedAt: new Date(),
            blockedReason: null,
          },
        });
        await tx.campaign.create({
          data: {
            organizationId,
            adAccountId: runtime.adAccountId!,
            metaCampaignId: response.id!,
            name: String(body.name).slice(0, 200),
            status: "PAUSED",
            objective,
            dailyBudgetCents: plan.dailyBudgetCents ?? null,
          },
        });
        await tx.auditLog.create({
          data: {
            organizationId,
            actorUserId: userId,
            action: "CAMPAIGN_PUBLISHED_PAUSED",
            entityType: "CampaignPlan",
            entityId: plan.id,
            afterJson: { metaCampaignId: response.id, status: "PUBLISHED_PAUSED" } as never,
            success: true,
          },
        });
        return next;
      });
      return { ok: true, plan: updated, status: 200 };
    } catch (cause) {
      const safe = friendlyErrorMessage(cause, "Não foi possível publicar na Meta. Nenhuma outra tentativa foi feita.");
      // A trava foi obtida; se a Meta falhar, devolvemos ao estado anterior para nova tentativa.
      await prisma.campaignPlan.update({
        where: { id: plan.id },
        data: { status: "APPROVED", blockedReason: safe },
      });
      await writeAudit({
        organizationId,
        actorUserId: userId,
        action: "CAMPAIGN_PUBLISH_FAILED",
        entityType: "CampaignPlan",
        entityId: plan.id,
        success: false,
        error: safe,
      });
      return result(safe, 502);
    }
  }

  const metaCampaignId = plan.metaCampaignId!;
  try {
    await graphPost(`/${metaCampaignId}`, runtime.accessToken, { status: "ACTIVE" });
    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.campaignPlan.update({
        where: { id: plan.id },
        data: { status: "ACTIVATED", activatedAt: new Date(), blockedReason: null },
      });
      await tx.campaign.updateMany({
        where: { organizationId, metaCampaignId },
        data: { status: "ACTIVE" },
      });
      await tx.auditLog.create({
        data: {
          organizationId,
          actorUserId: userId,
          action: "CAMPAIGN_ACTIVATED",
          entityType: "CampaignPlan",
          entityId: plan.id,
          afterJson: { status: "ACTIVATED", metaCampaignId: plan.metaCampaignId } as never,
          success: true,
        },
      });
      return next;
    });
    return { ok: true, plan: updated, status: 200 };
  } catch (cause) {
    const safe = friendlyErrorMessage(cause, "Não foi possível ativar a campanha na Meta. Nenhuma outra tentativa foi feita.");
    await prisma.campaignPlan.update({
      where: { id: plan.id },
      data: { status: "PUBLISHED_PAUSED", blockedReason: safe },
    });
    await writeAudit({
      organizationId,
      actorUserId: userId,
      action: "CAMPAIGN_ACTIVATION_FAILED",
      entityType: "CampaignPlan",
      entityId: plan.id,
      success: false,
      error: safe,
    });
    return result(safe, 502);
  }
}

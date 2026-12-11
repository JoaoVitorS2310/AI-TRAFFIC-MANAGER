import { prisma } from "@/server/db/prisma";
import { writeAudit } from "@/server/api/guards";

export type EditFormat = "9:16" | "4:5" | "1:1";

const FRAMING: Record<EditFormat, string> = {
  "9:16": "Enquadramento vertical: centralizar o assunto e deixar margem para legendas e interface do app.",
  "4:5": "Enquadramento 4:5: enquadrar o assunto no centro, com espaço para texto na parte inferior.",
  "1:1": "Enquadramento quadrado: manter o assunto centralizado e evitar cortes nas bordas.",
};

/**
 * Plano determinístico: nenhuma edição é executada aqui e nenhum dado é inferido
 * além do formato escolhido, do asset informado e das notas do usuário.
 */
export function buildCreativeEditPlan(input: {
  assetId: string;
  originalName: string;
  format: EditFormat;
  notes: string | null;
}) {
  return {
    assetId: input.assetId,
    sourceName: input.originalName,
    format: input.format,
    notes: input.notes,
    framing: { format: input.format, guidance: FRAMING[input.format] },
    suggestions: [
      {
        id: "silence",
        title: "Cortar silêncio",
        detail: "Remover trechos de silêncio detectados durante a revisão do vídeo. Nenhuma detecção automática foi executada.",
      },
      {
        id: "burned-captions",
        title: "Legendas queimadas",
        detail: "Inserir legendas fixas na imagem para leitura sem áudio, mantendo o texto revisado pelo responsável.",
      },
      {
        id: "cover",
        title: "Capa",
        detail: "Escolher um quadro revisado como capa, com rosto/produto legíveis no formato selecionado.",
      },
      {
        id: "music",
        title: "Música livre de direitos",
        detail: "Usar somente faixa livre de direitos, com licença conferida antes da aplicação.",
      },
    ],
    variations: [
      {
        id: "A",
        description: "Primeira variação: corte mais curto, com a mensagem principal no início.",
      },
      {
        id: "B",
        description: "Segunda variação: mesmo roteiro com ritmo e enquadramento diferentes para comparação.",
      },
    ],
    application: {
      executed: false,
      requiresWorker: true,
      note: "Nenhuma edição real de vídeo foi aplicada. A aplicação depende de worker/processamento e não foi executada.",
    },
  };
}

export async function createCreativeEditPlan(input: {
  organizationId: string;
  userId: string;
  assetId: string;
  format: EditFormat;
  notes: string | null;
}) {
  const asset = await prisma.creativeAsset.findFirst({
    where: { id: input.assetId, organizationId: input.organizationId },
    select: { id: true, originalName: true },
  });
  if (!asset) return null;

  const plan = await prisma.creativeEditPlan.create({
    data: {
      organizationId: input.organizationId,
      assetId: asset.id,
      status: "PENDING",
      planJson: buildCreativeEditPlan({
        assetId: asset.id,
        originalName: asset.originalName,
        format: input.format,
        notes: input.notes,
      }) as never,
    },
  });

  await writeAudit({
    organizationId: input.organizationId,
    actorUserId: input.userId,
    action: "CREATIVE_EDIT_PLAN_CREATED",
    entityType: "CreativeEditPlan",
    entityId: plan.id,
    after: { assetId: asset.id, format: input.format, status: "PENDING" },
  });

  return plan;
}

export function listCreativeEditPlans(organizationId: string, assetId?: string) {
  return prisma.creativeEditPlan.findMany({
    where: { organizationId, ...(assetId ? { assetId } : {}) },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export function findCreativeEditPlan(organizationId: string, id: string) {
  return prisma.creativeEditPlan.findFirst({ where: { id, organizationId } });
}

export type EditAction = "approve" | "reject";

export async function decideCreativeEditPlan(
  organizationId: string,
  userId: string,
  id: string,
  action: EditAction,
  confirmPhrase: string | undefined,
) {
  const plan = await findCreativeEditPlan(organizationId, id);
  if (!plan) return { error: "Plano de edição não encontrado", status: 404 } as const;
  if (plan.status !== "PENDING") return { error: "Este plano já foi decidido", status: 409 } as const;
  if (action === "approve" && confirmPhrase?.trim() !== "APROVO") {
    return { error: "Confirme com a frase APROVO", status: 400 } as const;
  }

  const status = action === "approve" ? "APPROVED" : "REJECTED";
  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.creativeEditPlan.update({
      where: { id: plan.id },
      data: { status, decidedAt: new Date(), decidedByUserId: userId },
    });
    await tx.auditLog.create({
      data: {
        organizationId,
        actorUserId: userId,
        action: action === "approve" ? "CREATIVE_EDIT_APPROVED" : "CREATIVE_EDIT_REJECTED",
        entityType: "CreativeEditPlan",
        entityId: plan.id,
        beforeJson: { status: plan.status } as never,
        afterJson: { status, applied: false } as never,
        success: true,
      },
    });
    return next;
  });

  return { error: null, status: 200, edit: updated } as const;
}

import { prisma } from "@/server/db/prisma";

export const PIX_UNAVAILABLE = {
  available: false,
  reason: "Gateway PIX não configurado",
} as const;

export async function getCreditsOverview(organizationId: string) {
  const [balance, transactions] = await Promise.all([
    prisma.creditBalance.findUnique({ where: { organizationId } }),
    prisma.creditTransaction.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return {
    balance: { balanceCents: balance?.balanceCents ?? 0 },
    transactions,
    /** Nenhum QR é gerado enquanto não houver confirmação externa real. */
    pix: PIX_UNAVAILABLE,
  };
}

/**
 * Registra apenas a intenção de recarga com o valor escolhido pelo usuário.
 * Créditos só entram na conta com confirmação externa real (webhook autenticado).
 */
export async function requestCreditTopup(input: {
  organizationId: string;
  userId: string;
  amountCents: number;
}) {
  const transaction = await prisma.$transaction(async (tx) => {
    const created = await tx.creditTransaction.create({
      data: {
        organizationId: input.organizationId,
        amountCents: input.amountCents,
        status: "PENDING",
      },
    });
    await tx.auditLog.create({
      data: {
        organizationId: input.organizationId,
        actorUserId: input.userId,
        action: "CREDIT_TOPUP_REQUESTED",
        entityType: "CreditTransaction",
        entityId: created.id,
        afterJson: { amountCents: input.amountCents, status: "PENDING", pix: PIX_UNAVAILABLE } as never,
        success: true,
      },
    });
    return created;
  });

  return { transaction, pix: PIX_UNAVAILABLE };
}

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/prisma";

const QUALITY_SIGNALS = [
  "whatsapp",
  "não respondem",
  "nao respondem",
  "poucas pessoas respondem",
  "qualidade dos leads",
  "muitos leads",
];

export function isClientFeedback(message: string) {
  const normalized = message.toLowerCase();
  return QUALITY_SIGNALS.some((signal) => normalized.includes(signal));
}

export async function listConversations(organizationId: string, userId: string, since?: Date) {
  return prisma.chatConversation.findMany({
    where: {
      organizationId,
      userId,
      ...(since ? { updatedAt: { gte: since } } : {}),
    },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, updatedAt: true },
    take: 30,
  });
}

export async function getConversation(organizationId: string, conversationId: string) {
  return prisma.chatConversation.findFirst({
    where: { id: conversationId, organizationId },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
}

export async function createConversation(organizationId: string, userId: string, title: string) {
  return prisma.chatConversation.create({
    data: { organizationId, userId, title: title.slice(0, 80) },
    select: { id: true, title: true },
  });
}

export async function appendMessage(
  organizationId: string,
  conversationId: string,
  role: "USER" | "ASSISTANT" | "SYSTEM",
  content: string,
  contextJson?: Prisma.InputJsonValue,
) {
  const created = await prisma.chatMessage.create({
    data: {
      organizationId,
      conversationId,
      role,
      content,
      ...(contextJson ? { contextJson } : {}),
    },
    select: { id: true },
  });
  await prisma.chatConversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });
  return created;
}

/** Confere que a mensagem existe e pertence à conversa da organização. */
export async function findConversationMessage(
  organizationId: string,
  conversationId: string,
  messageId: string,
) {
  return prisma.chatMessage.findFirst({
    where: { id: messageId, conversationId, organizationId, role: "ASSISTANT" },
    select: { id: true, content: true },
  });
}

/**
 * Feedback por mensagem salvo em ClientFeedback. O schema não tem coluna
 * messageId, então o ID da mensagem é registrado no início de `content`.
 */
export async function recordMessageFeedback(params: {
  organizationId: string;
  userId: string;
  conversationId: string;
  messageId: string;
  sentiment: "POSITIVE" | "NEGATIVE";
  excerpt?: string;
}) {
  const label = params.sentiment === "POSITIVE" ? "👍 Resposta útil" : "👎 Resposta não útil";
  const excerpt = params.excerpt ? `: ${params.excerpt.slice(0, 200)}` : "";
  return prisma.clientFeedback.create({
    data: {
      organizationId: params.organizationId,
      userId: params.userId,
      conversationId: params.conversationId,
      sentiment: params.sentiment,
      content: `[${params.messageId}] ${label}${excerpt}`,
    },
    select: { id: true },
  });
}

export async function recordFeedback(
  organizationId: string,
  userId: string,
  conversationId: string,
  content: string,
) {
  if (!isClientFeedback(content)) return false;
  await prisma.clientFeedback.create({
    data: { organizationId, userId, conversationId, content },
  });
  return true;
}

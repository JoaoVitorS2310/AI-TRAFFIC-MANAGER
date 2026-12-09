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
  await prisma.chatMessage.create({
    data: {
      organizationId,
      conversationId,
      role,
      content,
      ...(contextJson ? { contextJson } : {}),
    },
  });
  await prisma.chatConversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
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

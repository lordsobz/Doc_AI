import { MessageRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function createChatSession(userId: string, question: string) {
  return prisma.chatSession.create({
    data: {
      userId,
      title: buildSessionTitle(question)
    }
  });
}

export async function saveChatMessage(sessionId: string, role: MessageRole, content: string) {
  const message = await prisma.message.create({
    data: {
      sessionId,
      role,
      content
    }
  });

  await prisma.chatSession.update({
    where: { id: sessionId },
    data: {
      updatedAt: new Date()
    }
  });

  return message;
}

export async function listChatSessions(userId: string) {
  return prisma.chatSession.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1
      }
    }
  });
}

export async function getChatSessionMessages(sessionId: string, userId: string) {
  return prisma.chatSession.findFirst({
    where: {
      id: sessionId,
      userId
    },
    include: {
      messages: {
        orderBy: { createdAt: "asc" }
      }
    }
  });
}

function buildSessionTitle(question: string) {
  return question.trim().slice(0, 48) || "Cuoc tro chuyen moi";
}

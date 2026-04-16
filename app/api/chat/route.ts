import { MessageRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { generateChatReply } from "@/lib/ai";
import { createChatSession, saveChatMessage } from "@/lib/chat-store";
import { ensureDemoUser } from "@/lib/demo-user";
import { getActiveRulesSnapshot } from "@/lib/rules";

const chatSchema = z.object({
  question: z.string().min(3).max(4000),
  sessionId: z.string().min(1).optional().nullable()
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { question, sessionId } = chatSchema.parse(body);
    const user = await ensureDemoUser();
    const rules = await getActiveRulesSnapshot();
    const session = sessionId ? { id: sessionId } : await createChatSession(user.id, question);

    await saveChatMessage(session.id, MessageRole.USER, question);
    const answer = await generateChatReply(question, rules);
    await saveChatMessage(session.id, MessageRole.ASSISTANT, answer);

    return NextResponse.json({ answer, sessionId: session.id });
  } catch (error) {
    console.error("Chat route error:", error);
    const message = error instanceof Error ? error.message : "Khong the xu ly yeu cau tro chuyen.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

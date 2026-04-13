import { NextResponse } from "next/server";
import { listChatSessions } from "@/lib/chat-store";
import { ensureDemoUser } from "@/lib/demo-user";

export async function GET() {
  try {
    const user = await ensureDemoUser();
    const sessions = await listChatSessions(user.id);

    return NextResponse.json({
      sessions: sessions.map((session) => ({
        id: session.id,
        title: session.title,
        updatedAt: session.updatedAt,
        preview: session.messages[0]?.content || ""
      }))
    });
  } catch (error) {
    return NextResponse.json({ error: "Không thể tải danh sách cuộc trò chuyện." }, { status: 400 });
  }
}

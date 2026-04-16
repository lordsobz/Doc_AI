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
    const message = error instanceof Error ? error.message : "Khong the tai danh sach cuoc tro chuyen.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

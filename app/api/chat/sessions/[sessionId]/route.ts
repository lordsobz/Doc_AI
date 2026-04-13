import { NextResponse } from "next/server";
import { getChatSessionMessages } from "@/lib/chat-store";
import { ensureDemoUser } from "@/lib/demo-user";

type RouteContext = {
  params: {
    sessionId: string;
  };
};

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const user = await ensureDemoUser();
    const session = await getChatSessionMessages(params.sessionId, user.id);

    if (!session) {
      return NextResponse.json({ error: "Không tìm thấy cuộc trò chuyện." }, { status: 404 });
    }

    return NextResponse.json({
      session: {
        id: session.id,
        title: session.title,
        messages: session.messages.map((message) => ({
          id: message.id,
          role: message.role === "USER" ? "user" : "assistant",
          content: message.content,
          createdAt: message.createdAt
        }))
      }
    });
  } catch (error) {
    return NextResponse.json({ error: "Không thể tải nội dung cuộc trò chuyện." }, { status: 400 });
  }
}

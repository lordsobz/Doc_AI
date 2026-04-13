"use client";

import { useEffect, useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

type ChatPanelProps = {
  sessionId: string | null;
  composerKey: number;
  onSessionChange: (sessionId: string) => void;
  onMessageSaved: () => void;
};

const welcomeMessage: Message = {
  role: "assistant",
  content: "Xin chào, hôm nay tôi có thể giúp gì cho bạn?"
};

export function ChatPanel({ sessionId, composerKey, onSessionChange, onMessageSaved }: ChatPanelProps) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([welcomeMessage]);

  useEffect(() => {
    async function loadSession() {
      if (!sessionId) {
        setMessages([welcomeMessage]);
        return;
      }

      const response = await fetch(`/api/chat/sessions/${sessionId}`, { cache: "no-store" });
      const data = await response.json();

      if (data.session?.messages?.length) {
        setMessages(data.session.messages);
      } else {
        setMessages([welcomeMessage]);
      }
    }

    void loadSession();
  }, [sessionId, composerKey]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim()) return;

    const nextMessages = [...messages, { role: "user" as const, content: question.trim() }];
    setMessages(nextMessages);
    setQuestion("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question: nextMessages[nextMessages.length - 1].content,
          sessionId
        })
      });

      const data = await response.json();

      if (data.sessionId) {
        onSessionChange(data.sessionId);
      }

      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: data.answer || "Tôi chưa thể trả lời ở thời điểm này."
        }
      ]);
      onMessageSaved();
    } catch (error) {
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: "Dịch vụ trò chuyện không thể phản hồi. Hay kiểm tra cấu hình API và thử lại."
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="conversation-shell">
      <div className="conversation-list">
        {messages.map((message, index) => (
          <div key={`${message.role}-${index}`} className={`message-row ${message.role}`}>
            <div className="avatar">{message.role === "user" ? "B" : "AI"}</div>
            <div className={`message-bubble ${message.role}`}>
              <p>{message.content}</p>
            </div>
          </div>
        ))}
      </div>

      <form className="composer" onSubmit={handleSubmit}>
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Nhập tin nhắn..."
        />
        <div className="composer-actions">
          <span className="composer-hint">Enter để gửi, Shift + Enter để xuống dòng</span>
          <button type="submit" disabled={loading}>
            {loading ? "Đang trả lời" : "Gửi"}
          </button>
        </div>
      </form>
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import { ChatPanel } from "@/components/chat-panel";
import { DocumentChecker } from "@/components/document-checker";
import { RulesAdmin } from "@/components/rules-admin";

type ViewMode = "chat" | "document" | "rules";

type SessionSummary = {
  id: string;
  title: string;
  updatedAt: string;
  preview: string;
};

export function WorkspaceShell() {
  const [mode, setMode] = useState<ViewMode>("chat");
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [composerKey, setComposerKey] = useState(0);

  async function loadSessions() {
    const response = await fetch("/api/chat/sessions", { cache: "no-store" });
    const data = await response.json();
    const nextSessions = data.sessions || [];
    setSessions(nextSessions);

    if (!currentSessionId && nextSessions.length > 0) {
      setCurrentSessionId((previous) => previous ?? nextSessions[0].id);
    }
  }

  useEffect(() => {
    void loadSessions();
  }, []);

  function handleNewChat() {
    setMode("chat");
    setCurrentSessionId(null);
    setComposerKey((value) => value + 1);
  }

  function handleOpenSession(sessionId: string) {
    setMode("chat");
    setCurrentSessionId(sessionId);
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <button className="new-chat-button" type="button" onClick={handleNewChat}>
            Cuộc trò chuyện mới
          </button>

          <nav className="sidebar-nav">
            <button
              type="button"
              className={`nav-item ${mode === "chat" ? "active" : ""}`}
              onClick={() => setMode("chat")}
            >
              Hội thoại
            </button>
            <button
              type="button"
              className={`nav-item ${mode === "document" ? "active" : ""}`}
              onClick={() => setMode("document")}
            >
              Kiểm tra tài liệu
            </button>
            <button
              type="button"
              className={`nav-item ${mode === "rules" ? "active" : ""}`}
              onClick={() => setMode("rules")}
            >
              Quản lý quy định
            </button>
          </nav>

          {mode === "chat" ? (
            <div className="session-list">
              {sessions.length ? (
                sessions.map((session) => (
                  <button
                    key={session.id}
                    type="button"
                    className={`session-item ${currentSessionId === session.id ? "active" : ""}`}
                    onClick={() => handleOpenSession(session.id)}
                  >
                    <strong>{session.title || "Cuộc trò chuyện"}</strong>
                    <span>{session.preview || "Chưa có nội dung xem trước."}</span>
                  </button>
                ))
              ) : (
                <div className="empty-state">Chưa có cuộc trò chuyện nào.</div>
              )}
            </div>
          ) : null}
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-note">Trợ lý nội bộ</div>
        </div>
      </aside>

      <section className="main-shell">
        <header className="topbar">
          <div>
            <h1>
              {mode === "chat"
                ? "Trợ lý AI"
                : mode === "document"
                  ? "Kiểm tra tài liệu"
                  : "Quản lý quy định"}
            </h1>
          </div>
        </header>

        <div className="content-shell">
          {mode === "chat" ? (
            <ChatPanel
              key={`${currentSessionId ?? "new"}-${composerKey}`}
              sessionId={currentSessionId}
              composerKey={composerKey}
              onSessionChange={setCurrentSessionId}
              onMessageSaved={loadSessions}
            />
          ) : mode === "document" ? (
            <DocumentChecker />
          ) : (
            <RulesAdmin />
          )}
        </div>
      </section>
    </main>
  );
}

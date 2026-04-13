"use client";

import { useEffect, useState } from "react";
import { ChatPanel } from "@/components/chat-panel";
import { DocumentChecker } from "@/components/document-checker";

type ViewMode = "chat" | "document";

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
    setSessions(data.sessions || []);
  }

  useEffect(() => {
    void loadSessions();
  }, []);

  function handleNewChat() {
    setMode("chat");
    setCurrentSessionId(null);
    setComposerKey((value) => value + 1);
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
          </nav>

          {mode === "chat" ? (
            <div className="session-list">
              {sessions.map((session) => (
                <button
                  key={session.id}
                  type="button"
                  className={`session-item ${currentSessionId === session.id ? "active" : ""}`}
                  onClick={() => {
                    setMode("chat");
                    setCurrentSessionId(session.id);
                  }}
                >
                  <strong>{session.title}</strong>
                  <span>{session.preview}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-note">@GiangTr</div>
        </div>
      </aside>

      <section className="main-shell">
        <header className="topbar">
          <div>
            <h1>{mode === "chat" ? "Trợ lý AI" : "Kiểm tra tài liệu"}</h1>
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
          ) : (
            <DocumentChecker />
          )}
        </div>
      </section>
    </main>
  );
}

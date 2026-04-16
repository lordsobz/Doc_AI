"use client";

import { useEffect, useState } from "react";

type RuleVersion = {
  id: string;
  version: string;
  effectiveDate: string;
  isActive: boolean;
  sourceReference: string | null;
  checklist: string[];
  fullText: string | null;
};

type RuleItem = {
  id: string;
  code: string;
  title: string;
  category: string;
  status: string;
  versions: RuleVersion[];
};

const initialForm = {
  code: "",
  title: "",
  category: "document",
  version: "2026.04",
  effectiveDate: new Date().toISOString().slice(0, 10),
  sourceReference: "",
  checklistText: "",
  fullText: ""
};

export function RulesAdmin() {
  const [rules, setRules] = useState<RuleItem[]>([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function loadRules() {
    const response = await fetch("/api/rules", { cache: "no-store" });
    const data = await response.json();
    setRules(data.rules || []);
  }

  useEffect(() => {
    void loadRules();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setErrorMessage("");

    try {
      const checklist = form.checklistText
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean);

      const response = await fetch("/api/rules", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          code: form.code.trim(),
          title: form.title.trim(),
          category: form.category.trim(),
          version: form.version.trim(),
          effectiveDate: form.effectiveDate,
          sourceReference: form.sourceReference.trim(),
          checklist,
          fullText: form.fullText.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || "Không thể lưu quy định.");
        return;
      }

      setForm(initialForm);
      await loadRules();
    } catch (error) {
      setErrorMessage("Không thể kết nối tới dịch vụ quy định.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rules-shell">
      <form className="document-form" onSubmit={handleSubmit}>
        <div className="rules-grid">
          <input
            value={form.code}
            onChange={(event) => setForm((prev) => ({ ...prev, code: event.target.value }))}
            placeholder="Mã quy định"
          />
          <input
            value={form.version}
            onChange={(event) => setForm((prev) => ({ ...prev, version: event.target.value }))}
            placeholder="Phiên bản"
          />
        </div>

        <div className="rules-grid">
          <input
            value={form.title}
            onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
            placeholder="Tiêu đề quy định"
          />
          <input
            value={form.category}
            onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
            placeholder="Nhóm"
          />
        </div>

        <div className="rules-grid">
          <input
            type="date"
            value={form.effectiveDate}
            onChange={(event) => setForm((prev) => ({ ...prev, effectiveDate: event.target.value }))}
          />
          <input
            value={form.sourceReference}
            onChange={(event) => setForm((prev) => ({ ...prev, sourceReference: event.target.value }))}
            placeholder="Nguồn quy định"
          />
        </div>

        <textarea
          value={form.checklistText}
          onChange={(event) => setForm((prev) => ({ ...prev, checklistText: event.target.value }))}
          placeholder="Checklist, mỗi dòng là một mục"
        />

        <textarea
          value={form.fullText}
          onChange={(event) => setForm((prev) => ({ ...prev, fullText: event.target.value }))}
          placeholder="Mô tả đầy đủ quy định (tùy chọn)"
        />

        <div className="document-toolbar">
          <button type="submit" disabled={loading}>
            {loading ? "Đang lưu..." : "Lưu quy định"}
          </button>
        </div>
      </form>

      {errorMessage ? (
        <div className="analysis-panel">
          <div className="analysis-card">
            <span className="label">Lỗi</span>
            <p>{errorMessage}</p>
          </div>
        </div>
      ) : null}

      <div className="analysis-panel">
        {rules.length ? (
          rules.map((rule) => (
            <div key={rule.id} className="analysis-card">
              <span className="label">
                {rule.code} · {rule.category} · {rule.status}
              </span>
              <strong>{rule.title}</strong>
              <div className="analysis-list" style={{ marginTop: 12 }}>
                {rule.versions.map((version) => (
                  <div key={version.id} className="analysis-item">
                    <strong>
                      v{version.version} · {new Date(version.effectiveDate).toISOString().slice(0, 10)} ·{" "}
                      {version.isActive ? "ACTIVE" : "INACTIVE"}
                    </strong>
                    <p>{version.sourceReference || "Không có nguồn tham chiếu."}</p>
                    {version.checklist.length ? (
                      <p>{version.checklist.join(" | ")}</p>
                    ) : (
                      <p>Chưa có checklist.</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="analysis-card">
            <span className="label">Quy định</span>
            <p>Chưa có quy định nào trong hệ thống.</p>
          </div>
        )}
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import type { AnalysisResult } from "@/lib/types";

export function DocumentChecker() {
  const [documentText, setDocumentText] = useState("");
  const [documentTypeHint, setDocumentTypeHint] = useState("policy");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  async function handleAnalyze(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!documentText.trim()) return;

    setLoading(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ documentText, documentTypeHint })
      });

      const data = await response.json();
      setResult(data.result);
    } catch (error) {
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="document-shell">
      <form className="document-form" onSubmit={handleAnalyze}>
        <div className="document-toolbar">
          <select value={documentTypeHint} onChange={(event) => setDocumentTypeHint(event.target.value)}>
            <option value="policy">Chính sách</option>
            <option value="procedure">Quy trình</option>
            <option value="contract">Hợp đồng</option>
            <option value="invoice">Hóa đơn</option>
            <option value="general_document">Tài liệu chung</option>
          </select>
          <button type="submit" disabled={loading}>
            {loading ? "Đang phân tích..." : "Phân tích"}
          </button>
        </div>

        <textarea
          value={documentText}
          onChange={(event) => setDocumentText(event.target.value)}
          placeholder="Dán nội dung tài liệu để phân loại và kiểm tra..."
        />
      </form>

      {result ? (
        <div className="analysis-panel">
          <div className="analysis-summary">
            <div>
              <span className="label">Loại tài liệu</span>
              <strong>{result.documentType}</strong>
            </div>
            <div>
              <span className="label">Trạng thái</span>
              <strong>{result.complianceStatus}</strong>
            </div>
            <div>
              <span className="label">Điểm</span>
              <strong>{result.score}/100</strong>
            </div>
          </div>

          <div className="analysis-card">
            <span className="label">Tóm tắt</span>
            <p>{result.summary}</p>
          </div>

          <div className="analysis-grid">
            <div className="analysis-card">
              <span className="label">Vấn đề</span>
              <div className="analysis-list">
                {result.issues.map((issue, index) => (
                  <div className="analysis-item" key={`${issue.rule}-${index}`}>
                    <strong>
                      {issue.rule} · {issue.severity.toUpperCase()}
                    </strong>
                    <p>{issue.message}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="analysis-card">
              <span className="label">Định dạng</span>
              <div className="analysis-list">
                {result.formatChecks.map((check, index) => (
                  <div className="analysis-item" key={`${check.name}-${index}`}>
                    <strong>
                      {check.name} · {check.status.toUpperCase()}
                    </strong>
                    <p>{check.details}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="analysis-card">
            <span className="label">Đề xuất</span>
            <div className="analysis-list">
              {result.suggestedFixes.map((fix, index) => (
                <div className="analysis-item" key={`${fix}-${index}`}>
                  <p>{fix}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

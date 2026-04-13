import OpenAI from "openai";
import { z } from "zod";
import type { ActiveRuleSnapshot } from "@/lib/rules";
import { AnalysisResult } from "./types";

const analysisSchema = z.object({
  documentType: z.string(),
  complianceStatus: z.enum(["PASS", "NEEDS_REVIEW", "FAIL"]),
  score: z.number().min(0).max(100),
  issues: z.array(
    z.object({
      rule: z.string(),
      severity: z.enum(["low", "medium", "high"]),
      message: z.string()
    })
  ),
  formatChecks: z.array(
    z.object({
      name: z.string(),
      status: z.enum(["pass", "fail", "warning"]),
      details: z.string()
    })
  ),
  suggestedFixes: z.array(z.string()),
  summary: z.string()
});

const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

export async function generateChatReply(question: string, rules: ActiveRuleSnapshot[]) {
  const compactRules = rules.slice(0, 8).map((rule) => ({
    code: rule.code,
    title: rule.title,
    version: rule.version,
    effectiveDate: rule.effectiveDate,
    checklist: rule.checklist
  }));

  if (!client) {
    return [
      "OpenAI chua duoc cau hinh, day la phan hoi khoi tao tren may cuc bo.",
      `He thong dang nap ${rules.length} quy dinh hoat dong vao bo nho xu ly.`,
      `Cau hoi cua ban la: "${question.trim()}"`
    ].join(" ");
  }

  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
    input: [
      {
        role: "system",
        content: [
          {
            type: "text",
            text:
              "Ban la tro ly AI ho tro tuan thu va kiem tra tai lieu. Hay tra loi ngan gon, ro rang, va neu ro neu cau tra loi phu thuoc vao quy dinh dang ap dung."
          }
        ]
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: JSON.stringify({
              question,
              active_rules: compactRules
            })
          }
        ]
      }
    ]
  });

  return response.output_text;
}

export async function analyzeDocument(input: {
  documentText: string;
  documentTypeHint?: string;
  rules: ActiveRuleSnapshot[];
}): Promise<AnalysisResult> {
  if (!client) {
    return buildFallbackAnalysis(input);
  }

  try {
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content: [
            {
              type: "text",
              text:
                "Ban phan loai tai lieu va kiem tra muc do tuan thu voi cac quy dinh dang hoat dong. Hay tra ve JSON hop le voi cac khoa documentType, complianceStatus, score, issues, formatChecks, suggestedFixes, summary."
            }
          ]
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: JSON.stringify({
                document_text: input.documentText,
                document_type_hint: input.documentTypeHint || null,
                active_rules: input.rules
              })
            }
          ]
        }
      ]
    });

    return analysisSchema.parse(JSON.parse(response.output_text));
  } catch (error) {
    return buildFallbackAnalysis(input);
  }
}

function buildFallbackAnalysis(input: {
  documentText: string;
  documentTypeHint?: string;
  rules: ActiveRuleSnapshot[];
}): AnalysisResult {
  const foundEffectiveDate = /effective date|date|ngay hieu luc/i.test(input.documentText);
  const foundApproval = /approval|phe duyet|chu ky|signature/i.test(input.documentText);
  const score = 60 + (foundEffectiveDate ? 20 : 0) + (foundApproval ? 20 : 0);

  return {
    documentType: input.documentTypeHint || "general_document",
    complianceStatus: foundEffectiveDate && foundApproval ? "PASS" : foundApproval || foundEffectiveDate ? "NEEDS_REVIEW" : "FAIL",
    score,
    issues: [
      ...(!foundApproval
        ? [
            {
              rule: input.rules[0]?.code || "DOC-001",
              severity: "high" as const,
              message: "Khong tim thay muc phe duyet hoac thong tin chu ky ro rang."
            }
          ]
        : []),
      ...(!foundEffectiveDate
        ? [
            {
              rule: input.rules[1]?.code || "DOC-002",
              severity: "medium" as const,
              message: "Khong tim thay truong ngay hieu luc ro rang trong tai lieu."
            }
          ]
        : [])
    ],
    formatChecks: [
      {
        name: "Do dai noi dung",
        status: input.documentText.length > 20 ? "pass" : "warning",
        details: "Ban danh gia duoc tao tu dong khi phan tich AI khong tra ve JSON hop le."
      },
      {
        name: "Ngay hieu luc",
        status: foundEffectiveDate ? "pass" : "fail",
        details: foundEffectiveDate ? "Da tim thay dau hieu ngay hieu luc." : "Chua tim thay ngay hieu luc ro rang."
      },
      {
        name: "Phe duyet hoac chu ky",
        status: foundApproval ? "pass" : "warning",
        details: foundApproval ? "Da tim thay dau hieu phe duyet hoac chu ky." : "Chua tim thay thong tin phe duyet hoac chu ky."
      }
    ],
    suggestedFixes: [
      ...(!foundApproval ? ["Them muc phe duyet hoac chu ky vao cuoi tai lieu."] : []),
      ...(!foundEffectiveDate ? ["Them truong ngay hieu luc o phan tieu de hoac thong tin chung."] : []),
      "Kiem tra lai tai lieu voi quy dinh dang hoat dong trong he thong."
    ],
    summary: "He thong da dung che do phan tich du phong de tra ket qua on dinh."
  };
}

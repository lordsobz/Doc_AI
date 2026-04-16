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

const apiKey = process.env.OPENAI_API_KEY;
const forceLocalMode = process.env.FORCE_LOCAL_AI === "true";
let openAIUnavailable = false;

export async function generateChatReply(question: string, rules: ActiveRuleSnapshot[]) {
  if (shouldUseLocalMode()) {
    return buildFallbackChatReply(question, rules);
  }

  const compactRules = rules.slice(0, 8).map((rule) => ({
    code: rule.code,
    title: rule.title,
    version: rule.version,
    effectiveDate: rule.effectiveDate,
    checklist: rule.checklist
  }));

  try {
    return await createOpenAITextResponse({
      systemPrompt:
        "Ban la tro ly AI ho tro tuan thu va kiem tra tai lieu. Hay tra loi ngan gon, ro rang, va neu ro neu cau tra loi phu thuoc vao quy dinh dang ap dung.",
      userPayload: {
        question,
        active_rules: compactRules
      }
    });
  } catch (error) {
    markOpenAIUnavailable(error);
    return buildFallbackChatReply(question, rules);
  }
}

export async function analyzeDocument(input: {
  documentText: string;
  documentTypeHint?: string;
  rules: ActiveRuleSnapshot[];
}): Promise<AnalysisResult> {
  if (shouldUseLocalMode()) {
    return buildFallbackAnalysis(input);
  }

  try {
    const outputText = await createOpenAITextResponse({
      systemPrompt:
        "Ban phan loai tai lieu va kiem tra muc do tuan thu voi cac quy dinh dang hoat dong. Hay tra ve JSON hop le voi cac khoa documentType, complianceStatus, score, issues, formatChecks, suggestedFixes, summary.",
      userPayload: {
        document_text: input.documentText,
        document_type_hint: input.documentTypeHint || null,
        active_rules: input.rules
      }
    });

    return analysisSchema.parse(JSON.parse(outputText));
  } catch (error) {
    markOpenAIUnavailable(error);
    return buildFallbackAnalysis(input);
  }
}

function shouldUseLocalMode() {
  return !apiKey || forceLocalMode || openAIUnavailable;
}

function buildFallbackChatReply(question: string, rules: ActiveRuleSnapshot[]) {
  const normalized = question.toLowerCase();
  const matchedRules = rules.filter((rule) => {
    const haystack = `${rule.code} ${rule.title} ${rule.checklist.join(" ")}`.toLowerCase();
    return normalized.split(/\s+/).some((word) => word.length > 2 && haystack.includes(word));
  });

  if (matchedRules.length) {
    const topRules = matchedRules.slice(0, 2);
    return [
      "Toi dang o che do tro ly noi bo, nen se tra loi dua tren cac quy dinh hien co trong he thong.",
      ...topRules.map(
        (rule) =>
          `${rule.code} - ${rule.title}: ${rule.checklist.slice(0, 2).join(" ")}`
      ),
      "Neu ban muon, toi co the giup ban bien cau hoi nay thanh checklist kiem tra tai lieu."
    ].join("\n\n");
  }

  if (/(tom tat|tóm tắt|summary)/i.test(question)) {
    return "Toi co the tom tat noi dung, giai thich quy dinh, hoac chuyen no thanh danh sach buoc thuc hien. Hay dan noi dung can tom tat vao khung kiem tra tai lieu.";
  }

  if (/(quy dinh|rule|policy|chinh sach|quy trinh)/i.test(question)) {
    return `He thong hien dang co ${rules.length} quy dinh hoat dong. Ban co the hoi theo ma quy dinh, loai tai lieu, hoac yeu cau kiem tra mot muc cu the.`;
  }

  return [
    "Toi dang chay o che do tro ly offline, nhung van co the ho tro ban.",
    "Ban co the hoi ve quy dinh, yeu cau tai lieu, cach kiem tra dinh dang, hoac dan noi dung de toi phan tich.",
    `Cau hoi cua ban: "${question.trim()}"`
  ].join("\n\n");
}

async function createOpenAITextResponse(input: {
  systemPrompt: string;
  userPayload: unknown;
}) {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content: [
            {
              type: "input_text",
              text: input.systemPrompt
            }
          ]
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: JSON.stringify(input.userPayload)
            }
          ]
        }
      ]
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText);
  }

  const data = await response.json();
  return typeof data.output_text === "string" ? data.output_text : "";
}

function markOpenAIUnavailable(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (/insufficient_quota|billing|quota/i.test(message)) {
    openAIUnavailable = true;
  }
}

function buildFallbackAnalysis(input: {
  documentText: string;
  documentTypeHint?: string;
  rules: ActiveRuleSnapshot[];
}): AnalysisResult {
  const text = input.documentText.toLowerCase();
  const foundEffectiveDate = /effective date|date|ngay hieu luc|ngày hiệu lực/i.test(input.documentText);
  const foundApproval = /approval|phe duyet|phê duyệt|chu ky|chữ ký|signature/i.test(input.documentText);
  const foundTitle = text.trim().length > 20;
  const foundOwner = /don vi|đơn vị|owner|department|phong ban|phòng ban/i.test(input.documentText);

  const passedChecks = [foundTitle, foundEffectiveDate, foundApproval, foundOwner].filter(Boolean).length;
  const score = Math.max(45, passedChecks * 25);

  const issues = [];
  if (!foundTitle) {
    issues.push({
      rule: input.rules[0]?.code || "DOC-001",
      severity: "medium" as const,
      message: "Tai lieu qua ngan hoac chua the hien ro phan tieu de."
    });
  }
  if (!foundEffectiveDate) {
    issues.push({
      rule: input.rules[0]?.code || "DOC-001",
      severity: "medium" as const,
      message: "Khong tim thay truong ngay hieu luc ro rang trong tai lieu."
    });
  }
  if (!foundOwner) {
    issues.push({
      rule: input.rules[0]?.code || "DOC-001",
      severity: "low" as const,
      message: "Chua thay thong tin don vi so huu hoac don vi phe duyet."
    });
  }
  if (!foundApproval) {
    issues.push({
      rule: input.rules[1]?.code || "DOC-002",
      severity: "high" as const,
      message: "Khong tim thay muc phe duyet hoac thong tin chu ky ro rang."
    });
  }

  return {
    documentType: inferDocumentType(input.documentText, input.documentTypeHint),
    complianceStatus: score >= 90 ? "PASS" : score >= 65 ? "NEEDS_REVIEW" : "FAIL",
    score,
    issues,
    formatChecks: [
      {
        name: "Tieu de tai lieu",
        status: foundTitle ? "pass" : "warning",
        details: foundTitle ? "Da tim thay noi dung mo dau du dai de xem nhu co tieu de." : "Nen bo sung tieu de ro rang cho tai lieu."
      },
      {
        name: "Ngay hieu luc",
        status: foundEffectiveDate ? "pass" : "fail",
        details: foundEffectiveDate ? "Da tim thay dau hieu ngay hieu luc." : "Chua tim thay ngay hieu luc ro rang."
      },
      {
        name: "Don vi phu trach",
        status: foundOwner ? "pass" : "warning",
        details: foundOwner ? "Da tim thay thong tin don vi phu trach hoac phong ban." : "Nen them don vi so huu hoac phong ban phu trach."
      },
      {
        name: "Phe duyet hoac chu ky",
        status: foundApproval ? "pass" : "warning",
        details: foundApproval ? "Da tim thay dau hieu phe duyet hoac chu ky." : "Chua tim thay thong tin phe duyet hoac chu ky."
      }
    ],
    suggestedFixes: [
      ...(!foundTitle ? ["Them tieu de ro rang o dau tai lieu."] : []),
      ...(!foundEffectiveDate ? ["Them truong ngay hieu luc o phan thong tin chung."] : []),
      ...(!foundOwner ? ["Them don vi so huu, phong ban, hoac nguoi phu trach."] : []),
      ...(!foundApproval ? ["Them muc phe duyet hoac chu ky vao cuoi tai lieu."] : []),
      "Kiem tra lai tai lieu voi quy dinh dang hoat dong trong he thong."
    ],
    summary:
      score >= 90
        ? "Tai lieu dat nhieu tieu chi co ban trong che do danh gia noi bo."
        : score >= 65
          ? "Tai lieu da dat mot phan yeu cau, nhung van can ra soat them truoc khi su dung."
          : "Tai lieu dang thieu nhieu thanh phan quan trong va nen duoc chinh sua."
  };
}

function inferDocumentType(documentText: string, hint?: string) {
  const text = documentText.toLowerCase();
  if (/hop dong|hợp đồng|contract/.test(text)) return "contract";
  if (/hoa don|hóa đơn|invoice/.test(text)) return "invoice";
  if (/quy trinh|procedure/.test(text)) return "procedure";
  if (/chinh sach|chính sách|policy/.test(text)) return "policy";
  return hint || "general_document";
}

import { ComplianceStatus } from "@prisma/client";
import pdfParse from "pdf-parse";
import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeDocument } from "@/lib/ai";
import { ensureDemoUser } from "@/lib/demo-user";
import { prisma } from "@/lib/prisma";
import { getActiveRulesSnapshot } from "@/lib/rules";

export const runtime = "nodejs";

const analysisSchema = z.object({
  documentText: z.string().min(1).max(50000),
  documentTypeHint: z.string().min(3).max(100).optional()
});

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const documentTypeHint = toOptionalString(formData.get("documentTypeHint"));
    const pastedText = toOptionalString(formData.get("documentText"));
    const extractedFromFile = isUploadedFile(file) ? await extractTextFromFile(file) : "";
    const documentText = [pastedText, extractedFromFile].filter(Boolean).join("\n\n").trim();

    if (!documentText) {
      return NextResponse.json({ error: "Vui long nhap noi dung hoac chon tep de phan tich." }, { status: 400 });
    }

    const input = analysisSchema.parse({
      documentText,
      documentTypeHint: documentTypeHint || undefined
    });

    const user = await ensureDemoUser();
    const rules = await getActiveRulesSnapshot();
    const result = await analyzeDocument({
      ...input,
      rules
    });

    const fileName = isUploadedFile(file) ? file.name : `tai-lieu-${Date.now()}.txt`;
    const fileType = isUploadedFile(file) ? file.type || inferFileType(file.name) : "text/plain";

    const document = await prisma.document.create({
      data: {
        userId: user.id,
        fileName,
        fileType,
        extractedText: input.documentText,
        detectedType: result.documentType
      }
    });

    await prisma.documentAnalysis.create({
      data: {
        documentId: document.id,
        analyzedByUserId: user.id,
        complianceStatus: result.complianceStatus as ComplianceStatus,
        classification: result.documentType,
        score: result.score,
        resultJson: result,
        ruleSnapshotJson: rules
      }
    });

    return NextResponse.json({ result });
  } catch (error) {
    console.error("Analyze route error:", error);
    const message = error instanceof Error ? error.message : "Khong the phan tich tai lieu.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

async function extractTextFromFile(file: UploadedFileLike) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const mimeType = file.type || inferFileType(file.name);

  if (mimeType === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    const parsed = await pdfParse(buffer);
    return parsed.text.trim();
  }

  if (mimeType === "text/plain" || file.name.toLowerCase().endsWith(".txt")) {
    return buffer.toString("utf-8").trim();
  }

  throw new Error("Chi ho tro tep .txt hoac .pdf.");
}

function inferFileType(fileName: string) {
  const lowered = fileName.toLowerCase();
  if (lowered.endsWith(".pdf")) return "application/pdf";
  if (lowered.endsWith(".txt")) return "text/plain";
  return "application/octet-stream";
}

function toOptionalString(value: FormDataEntryValue | null) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

type UploadedFileLike = {
  name: string;
  type: string;
  arrayBuffer: () => Promise<ArrayBuffer>;
};

function isUploadedFile(value: FormDataEntryValue | null): value is UploadedFileLike {
  return !!value && typeof value !== "string" && typeof (value as UploadedFileLike).arrayBuffer === "function";
}

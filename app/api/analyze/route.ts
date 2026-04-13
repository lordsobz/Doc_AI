import { ComplianceStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeDocument } from "@/lib/ai";
import { ensureDemoUser } from "@/lib/demo-user";
import { prisma } from "@/lib/prisma";
import { getActiveRulesSnapshot } from "@/lib/rules";

const analysisSchema = z.object({
  documentText: z.string().min(20).max(50000),
  documentTypeHint: z.string().min(3).max(100).optional()
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = analysisSchema.parse(body);
    const user = await ensureDemoUser();
    const rules = await getActiveRulesSnapshot();
    const result = await analyzeDocument({
      ...input,
      rules
    });

    const document = await prisma.document.create({
      data: {
        userId: user.id,
        fileName: `tai-lieu-${Date.now()}.txt`,
        fileType: "text/plain",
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
    return NextResponse.json({ error: "Không thể phân tích tài liệu." }, { status: 400 });
  }
}

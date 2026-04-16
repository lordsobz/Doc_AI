import { RuleStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const createRuleSchema = z.object({
  code: z.string().min(2).max(50),
  title: z.string().min(3).max(200),
  category: z.string().min(2).max(100),
  version: z.string().min(1).max(50),
  effectiveDate: z.string().min(10).max(30),
  sourceReference: z.string().max(200).optional().or(z.literal("")),
  checklist: z.array(z.string().min(3)).min(1),
  fullText: z.string().optional().or(z.literal(""))
});

export async function GET() {
  try {
    const rules = await prisma.rule.findMany({
      include: {
        versions: {
          orderBy: { effectiveDate: "desc" }
        }
      },
      orderBy: { updatedAt: "desc" }
    });

    return NextResponse.json({
      rules: rules.map((rule) => ({
        id: rule.id,
        code: rule.code,
        title: rule.title,
        category: rule.category,
        status: rule.status,
        versions: rule.versions.map((version) => ({
          id: version.id,
          version: version.version,
          effectiveDate: version.effectiveDate,
          isActive: version.isActive,
          sourceReference: version.sourceReference,
          checklist: Array.isArray(version.checklistJson) ? version.checklistJson : [],
          fullText: version.fullText
        }))
      }))
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Khong the tai danh sach quy dinh.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = createRuleSchema.parse(body);

    const rule = await prisma.rule.upsert({
      where: { code: input.code },
      update: {
        title: input.title,
        category: input.category,
        status: RuleStatus.ACTIVE
      },
      create: {
        code: input.code,
        title: input.title,
        category: input.category,
        status: RuleStatus.ACTIVE
      }
    });

    await prisma.ruleVersion.updateMany({
      where: { ruleId: rule.id },
      data: { isActive: false }
    });

    const version = await prisma.ruleVersion.upsert({
      where: {
        ruleId_version: {
          ruleId: rule.id,
          version: input.version
        }
      },
      update: {
        effectiveDate: new Date(input.effectiveDate),
        isActive: true,
        sourceReference: input.sourceReference || null,
        checklistJson: input.checklist,
        fullText: input.fullText || null
      },
      create: {
        ruleId: rule.id,
        version: input.version,
        effectiveDate: new Date(input.effectiveDate),
        isActive: true,
        sourceReference: input.sourceReference || null,
        checklistJson: input.checklist,
        fullText: input.fullText || null
      }
    });

    return NextResponse.json({
      rule: {
        id: rule.id,
        code: rule.code,
        title: rule.title,
        category: rule.category,
        status: rule.status,
        version: {
          id: version.id,
          version: version.version
        }
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Khong the luu quy dinh.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

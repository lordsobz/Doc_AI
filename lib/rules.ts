import { prisma } from "@/lib/prisma";
import { sampleRules } from "@/lib/mock-data";

export type ActiveRuleSnapshot = {
  code: string;
  title: string;
  category: string;
  version: string;
  effectiveDate: string;
  sourceReference?: string | null;
  checklist: string[];
  fullText?: string | null;
};

export async function getActiveRulesSnapshot(): Promise<ActiveRuleSnapshot[]> {
  const rules = await prisma.ruleVersion.findMany({
    where: {
      isActive: true,
      rule: {
        status: "ACTIVE"
      }
    },
    include: {
      rule: true
    },
    orderBy: [{ effectiveDate: "desc" }]
  });

  if (!rules.length) {
    return sampleRules.map((rule) => ({
      code: rule.code,
      title: rule.title,
      category: "general",
      version: rule.version,
      effectiveDate: rule.effectiveDate,
      sourceReference: null,
      checklist: rule.checklist,
      fullText: null
    }));
  }

  return rules.map((ruleVersion) => ({
    code: ruleVersion.rule.code,
    title: ruleVersion.rule.title,
    category: ruleVersion.rule.category,
    version: ruleVersion.version,
    effectiveDate: ruleVersion.effectiveDate.toISOString().slice(0, 10),
    sourceReference: ruleVersion.sourceReference,
    checklist: Array.isArray(ruleVersion.checklistJson) ? (ruleVersion.checklistJson as string[]) : [],
    fullText: ruleVersion.fullText
  }));
}

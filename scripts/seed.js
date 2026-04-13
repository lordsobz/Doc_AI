const { PrismaClient, RuleStatus } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const rules = [
    {
      code: "DOC-001",
      title: "Yeu cau phan tieu de tai lieu",
      category: "document",
      version: "2026.04",
      effectiveDate: new Date("2026-04-01"),
      checklistJson: [
        "Tai lieu phai co tieu de ro rang.",
        "Tai lieu phai co ngay hieu luc.",
        "Tai lieu phai ghi don vi so huu hoac don vi phe duyet."
      ],
      fullText: "Quy dinh tieu de tai lieu, ngay hieu luc va don vi chiu trach nhiem.",
      sourceReference: "Noi bo"
    },
    {
      code: "DOC-002",
      title: "Yeu cau ve phe duyet va chu ky",
      category: "document",
      version: "2026.04",
      effectiveDate: new Date("2026-04-05"),
      checklistJson: [
        "Tai lieu chinh sach va quy trinh phai co muc phe duyet.",
        "Phan cuoi phai co chu ky hoac thong tin phe duyet."
      ],
      fullText: "Quy dinh bat buoc ve phe duyet, chu ky va sieu du lieu phe duyet.",
      sourceReference: "Noi bo"
    }
  ];

  for (const entry of rules) {
    const rule = await prisma.rule.upsert({
      where: { code: entry.code },
      update: {
        title: entry.title,
        category: entry.category,
        status: RuleStatus.ACTIVE
      },
      create: {
        code: entry.code,
        title: entry.title,
        category: entry.category,
        status: RuleStatus.ACTIVE
      }
    });

    await prisma.ruleVersion.upsert({
      where: {
        ruleId_version: {
          ruleId: rule.id,
          version: entry.version
        }
      },
      update: {
        effectiveDate: entry.effectiveDate,
        isActive: true,
        sourceReference: entry.sourceReference,
        checklistJson: entry.checklistJson,
        fullText: entry.fullText
      },
      create: {
        ruleId: rule.id,
        version: entry.version,
        effectiveDate: entry.effectiveDate,
        isActive: true,
        sourceReference: entry.sourceReference,
        checklistJson: entry.checklistJson,
        fullText: entry.fullText
      }
    });

    await prisma.ruleVersion.updateMany({
      where: {
        ruleId: rule.id,
        NOT: {
          version: entry.version
        }
      },
      data: {
        isActive: false
      }
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

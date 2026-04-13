import { prisma } from "@/lib/prisma";
import { DEMO_USER_EMAIL, DEMO_USER_NAME } from "@/lib/app-config";

export async function ensureDemoUser() {
  return prisma.user.upsert({
    where: { email: DEMO_USER_EMAIL },
    update: { name: DEMO_USER_NAME },
    create: {
      email: DEMO_USER_EMAIL,
      name: DEMO_USER_NAME
    }
  });
}

import { prisma } from "@/lib/prisma";
import { newsletterSchema } from "@/lib/validators";
import { fail, ok, readJson, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "newsletter", 10, 10 * 60 * 1000);
  if (limited) return limited;
  const parsed = newsletterSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  await prisma.newsletterSubscriber.upsert({
    where: { email: parsed.data.email },
    update: { isActive: true },
    create: { email: parsed.data.email },
  });
  return ok({ message: "عضویت شما در خبرنامه ثبت شد." });
}

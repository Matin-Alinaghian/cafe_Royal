import { prisma } from "@/lib/prisma";
import { contactSchema } from "@/lib/validators";
import { fail, ok, readJson, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { notifyAdmins } from "@/lib/notifications";
import { truncate } from "@/lib/utils";

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "contact", 5, 15 * 60 * 1000);
  if (limited) return limited;
  const parsed = contactSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const data = parsed.data;
  await prisma.contactMessage.create({
    data: {
      name: data.name,
      email: data.email ?? undefined,
      phone: data.phone ?? undefined,
      subject: data.subject || undefined,
      message: data.message,
    },
  });
  await notifyAdmins({
    type: "CONTACT",
    titleFa: "پیام جدید از فرم تماس",
    titleEn: "New contact message",
    bodyFa: `${data.name}: ${truncate(data.message, 90)}`,
    bodyEn: `New message from ${data.name}`,
    link: "/admin/customers",
  });
  return ok({ message: "پیام شما دریافت شد." });
}

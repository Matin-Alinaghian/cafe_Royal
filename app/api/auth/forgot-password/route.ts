import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { forgotPasswordSchema } from "@/lib/validators";
import { fail, ok, readJson, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { emailTemplate, sendEmail } from "@/lib/notifications";

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "forgot-password", 6, 15 * 60 * 1000);
  if (limited) return limited;
  const parsed = forgotPasswordSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);

  const generic = { message: "اگر این ایمیل در سایت ثبت شده باشد، لینک بازیابی برای شما ارسال می‌شود." };
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true, name: true, isActive: true } });
  if (!user || !user.isActive) return ok(generic);

  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  await prisma.passwordResetToken.create({
    data: { tokenHash, userId: user.id, expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
  });
  const appUrl = (process.env.APP_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
  const resetUrl = `${appUrl}/reset-password?token=${token}`;
  const delivery = await sendEmail({
    to: parsed.data.email,
    subject: "بازیابی رمز عبور کافه رویال",
    html: emailTemplate("بازیابی رمز عبور", [`${user.name} عزیز، برای تعیین رمز جدید روی دکمه زیر بزنید. این لینک تا یک ساعت معتبر است.`, "اگر شما این درخواست را نداده‌اید، این ایمیل را نادیده بگیرید."], resetUrl),
  });
  if (process.env.NODE_ENV !== "production" && !delivery.sent) {
    return ok({ ...generic, devResetUrl: resetUrl });
  }
  return ok(generic);
}

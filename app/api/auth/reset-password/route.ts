import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { resetPasswordSchema } from "@/lib/validators";
import { fail, ok, readJson, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { hashPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "reset-password", 10, 30 * 60 * 1000);
  if (limited) return limited;
  const parsed = resetPasswordSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);

  const tokenHash = crypto.createHash("sha256").update(parsed.data.token).digest("hex");
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash }, include: { user: { select: { id: true, isActive: true } } } });
  if (!record || record.usedAt || record.expiresAt < new Date() || !record.user.isActive) {
    return fail("لینک بازیابی نامعتبر یا منقضی شده است. لطفاً دوباره درخواست دهید.", 400);
  }
  const passwordHash = await hashPassword(parsed.data.password);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash, sessionVersion: { increment: 1 } } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.passwordResetToken.updateMany({ where: { userId: record.userId, id: { not: record.id }, usedAt: null }, data: { usedAt: new Date() } }),
  ]);
  return ok({ message: "رمز عبور شما تغییر کرد. اکنون می‌توانید وارد شوید." });
}

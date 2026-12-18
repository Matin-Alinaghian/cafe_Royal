import { prisma } from "@/lib/prisma";
import { changePasswordSchema, profileSchema } from "@/lib/validators";
import { fail, isErrorResponse, ok, readJson, requireCustomer, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { hashPassword, verifyPassword } from "@/lib/auth";

export async function PATCH(req: Request) {
  const session = await requireCustomer();
  if (isErrorResponse(session)) return session;
  const parsed = profileSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const user = await prisma.user.update({
    where: { id: session.id },
    data: { name: parsed.data.name, phone: parsed.data.phone ?? null },
    select: { id: true, name: true, email: true, phone: true },
  });
  return ok({ user });
}

export async function PUT(req: Request) {
  const session = await requireCustomer();
  if (isErrorResponse(session)) return session;
  const limited = enforceRateLimit(req, "change-password", 8, 15 * 60 * 1000, session.id);
  if (limited) return limited;
  const parsed = changePasswordSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { passwordHash: true, sessionVersion: true } });
  if (!user) return fail("حساب کاربری یافت نشد.", 404);
  const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!valid) return fail("رمز عبور فعلی اشتباه است.", 400, { field: "currentPassword" });
  const passwordHash = await hashPassword(parsed.data.newPassword);
  const nextVersion = user.sessionVersion + 1;
  await prisma.user.update({ where: { id: session.id }, data: { passwordHash, sessionVersion: nextVersion } });
  const { createCustomerSession } = await import("@/lib/auth");
  await createCustomerSession(session.id, nextVersion);
  return ok({ message: "رمز عبور با موفقیت تغییر کرد." });
}

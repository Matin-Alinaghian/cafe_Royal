import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators";
import { fail, logActivity, ok, readJson, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createAdminSession, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const parsed = loginSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const limited = enforceRateLimit(req, "admin-login", 10, 15 * 60 * 1000, parsed.data.email);
  if (limited) return limited;

  const admin = await prisma.adminUser.findUnique({ where: { email: parsed.data.email }, include: { role: true } });
  const valid = admin ? await verifyPassword(parsed.data.password, admin.passwordHash) : false;
  if (!admin || !valid || !admin.isActive) return fail("ایمیل یا رمز عبور مدیریت اشتباه است یا حساب غیرفعال شده است.", 401);

  await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await createAdminSession(admin.id);
  await logActivity(admin.id, "LOGIN", "auth", admin.id, { role: admin.role.code }, req);
  return ok({ id: admin.id, name: admin.name, email: admin.email, role: admin.role.code });
}

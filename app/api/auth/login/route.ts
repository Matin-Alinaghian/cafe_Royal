import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators";
import { fail, ok, readJson, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createCustomerSession, verifyPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const parsed = loginSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const limited = enforceRateLimit(req, "login", 15, 15 * 60 * 1000, parsed.data.email);
  if (limited) return limited;

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  const valid = user ? await verifyPassword(parsed.data.password, user.passwordHash) : false;
  if (!user || !valid || !user.isActive) {
    return fail("ایمیل یا رمز عبور اشتباه است.", 401);
  }
  await createCustomerSession(user.id, user.sessionVersion);
  return ok({ id: user.id, name: user.name, email: user.email });
}

import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators";
import { fail, ok, readJson, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createCustomerSession, hashPassword } from "@/lib/auth";
import { sendEmail, emailTemplate } from "@/lib/notifications";

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "register", 8, 60 * 60 * 1000);
  if (limited) return limited;
  const parsed = registerSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const { name, email, phone, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return fail("این ایمیل قبلاً ثبت شده است. وارد شوید یا ایمیل دیگری استفاده کنید.", 409);

  const passwordHash = await hashPassword(password);
  try {
    const user = await prisma.user.create({
      data: { name, email, phone: phone ?? undefined, passwordHash },
      select: { id: true, name: true, email: true, sessionVersion: true },
    });
    await prisma.notification.create({
      data: {
        userId: user.id,
        type: "WELCOME",
        titleFa: "به کافه رویال خوش آمدید",
        titleEn: "Welcome to Royal Coffee",
        bodyFa: "حساب شما ساخته شد. با هر خرید امتیاز وفاداری دریافت می‌کنید و می‌توانید سفارش‌ها و رزروهای خود را پیگیری کنید.",
        bodyEn: "Your account is ready. Earn loyalty points with every order and track your reservations.",
        link: "/account?tab=loyalty",
      },
    });
    await createCustomerSession(user.id, user.sessionVersion);
    await sendEmail({
      to: email,
      subject: "به کافه رویال خوش آمدید",
      html: emailTemplate("به کافه رویال خوش آمدید", [`${name} عزیز، حساب شما با موفقیت ساخته شد.`, "منتظر سفارش‌های خوشمزه شما هستیم."], `${process.env.APP_URL || "http://127.0.0.1:3000"}/menu`),
    });
    return ok({ id: user.id, name: user.name, email: user.email }, 201);
  } catch (error) {
    console.error("[register]", error);
    return fail("ساخت حساب انجام نشد. لطفاً دوباره تلاش کنید.", 500);
  }
}

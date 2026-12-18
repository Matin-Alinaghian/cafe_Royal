import { prisma } from "@/lib/prisma";
import { trackOrderSchema } from "@/lib/validators";
import { fail, ok, readJson, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { toEnglishDigits } from "@/lib/utils";

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "track", 20, 10 * 60 * 1000);
  if (limited) return limited;
  const parsed = trackOrderSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const number = toEnglishDigits(parsed.data.orderNumber).trim().toUpperCase();
  const order = await prisma.order.findUnique({
    where: { orderNumber: number },
    select: { orderNumber: true, customerPhone: true, accessToken: true },
  });
  if (!order || order.customerPhone !== parsed.data.phone) {
    return fail("سفارشی با این مشخصات پیدا نشد. شماره سفارش و موبایل را بررسی کنید.", 404);
  }
  return ok({ orderNumber: order.orderNumber, accessToken: order.accessToken });
}

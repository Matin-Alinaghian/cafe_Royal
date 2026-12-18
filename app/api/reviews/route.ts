import { prisma } from "@/lib/prisma";
import { reviewSchema } from "@/lib/validators";
import { fail, ok, readJson, requireCustomer, isErrorResponse, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { notifyAdmins } from "@/lib/notifications";

export async function POST(req: Request) {
  const session = await requireCustomer();
  if (isErrorResponse(session)) return session;
  const limited = enforceRateLimit(req, "review", 6, 30 * 60 * 1000, session.id);
  if (limited) return limited;
  const parsed = reviewSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const product = await prisma.product.findUnique({ where: { id: parsed.data.productId }, select: { id: true, nameFa: true } });
  if (!product) return fail("محصول یافت نشد.", 404);

  const review = await prisma.review.upsert({
    where: { productId_userId: { productId: product.id, userId: session.id } },
    update: { rating: parsed.data.rating, comment: parsed.data.comment, status: "PENDING", authorName: session.name },
    create: { productId: product.id, userId: session.id, rating: parsed.data.rating, comment: parsed.data.comment, authorName: session.name, status: "PENDING" },
  });
  await notifyAdmins({
    type: "REVIEW",
    titleFa: "نظر جدید در انتظار تایید",
    titleEn: "New review awaiting moderation",
    bodyFa: `${session.name} برای «${product.nameFa}» نظری با امتیاز ${parsed.data.rating} ثبت کرد.`,
    bodyEn: `${session.name} reviewed ${product.nameFa}.`,
    link: "/admin/reviews",
  });
  return ok({ id: review.id, message: "نظر شما ثبت شد و پس از تایید نمایش داده می‌شود." }, 201);
}

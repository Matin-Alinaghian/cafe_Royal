import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { couponSchema } from "@/lib/validators";
import { fail, isErrorResponse, logActivity, ok, readJson, requireAdmin, zodMessage } from "@/lib/api";

function dataFrom(input: ReturnType<typeof couponSchema.parse>) {
  return {
    code: input.code, descriptionFa: input.descriptionFa || null, descriptionEn: input.descriptionEn || null, type: input.type, value: input.value,
    minOrder: input.minOrder, maxDiscount: input.maxDiscount, usageLimit: input.usageLimit, perUserLimit: input.perUserLimit,
    startsAt: input.startsAt, expiresAt: input.expiresAt, isActive: input.isActive,
  };
}

export async function POST(req: Request) {
  const admin = await requireAdmin("coupons.manage");
  if (isErrorResponse(admin)) return admin;
  const parsed = couponSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  try {
    const coupon = await prisma.coupon.create({ data: dataFrom(parsed.data) });
    await logActivity(admin.id, "CREATE", "coupon", coupon.id, { code: coupon.code }, req);
    return ok({ coupon }, 201);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail("این کد تخفیف قبلاً ثبت شده است.", 409);
    console.error("[admin:coupon:create]", error);
    return fail("ثبت کد تخفیف انجام نشد.", 500);
  }
}

export async function PUT(req: Request) {
  const admin = await requireAdmin("coupons.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه کد تخفیف معتبر نیست.", 400);
  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) return fail("کد تخفیف یافت نشد.", 404);
  try {
    const coupon = await prisma.coupon.update({ where: { id }, data: dataFrom(parsed.data) });
    await logActivity(admin.id, "UPDATE", "coupon", id, { code: coupon.code, isActive: coupon.isActive }, req);
    return ok({ coupon });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail("این کد تخفیف قبلاً ثبت شده است.", 409);
    console.error("[admin:coupon:update]", error);
    return fail("به‌روزرسانی کد تخفیف انجام نشد.", 500);
  }
}

export async function DELETE(req: Request) {
  const admin = await requireAdmin("coupons.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه کد تخفیف معتبر نیست.", 400);
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) return fail("کد تخفیف یافت نشد.", 404);
  await prisma.coupon.delete({ where: { id } });
  await logActivity(admin.id, "DELETE", "coupon", id, { code: existing.code }, req);
  return ok({ ok: true });
}

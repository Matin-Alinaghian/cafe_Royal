import { prisma } from "@/lib/prisma";
import { categorySchema } from "@/lib/validators";
import { fail, isErrorResponse, logActivity, ok, readJson, requireAdmin, zodMessage } from "@/lib/api";
import { slugify } from "@/lib/utils";

export async function POST(req: Request) {
  const admin = await requireAdmin("categories.manage");
  if (isErrorResponse(admin)) return admin;
  const parsed = categorySchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const data = parsed.data;
  const slug = data.slug || slugify(data.nameEn);
  if (!slug) return fail("نامک دسته‌بندی را وارد کنید.", 400);
  const exists = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
  if (exists) return fail("این نامک قبلاً برای دسته‌بندی دیگری استفاده شده است.", 409);
  const category = await prisma.category.create({
    data: { slug, nameFa: data.nameFa, nameEn: data.nameEn, descriptionFa: data.descriptionFa || null, descriptionEn: data.descriptionEn || null, icon: data.icon, sortOrder: data.sortOrder, isActive: data.isActive },
  });
  await logActivity(admin.id, "CREATE", "category", category.id, { name: category.nameFa }, req);
  return ok({ category }, 201);
}

export async function PUT(req: Request) {
  const admin = await requireAdmin("categories.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه دسته‌بندی معتبر نیست.", 400);
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const data = parsed.data;
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) return fail("دسته‌بندی یافت نشد.", 404);
  const slug = data.slug || existing.slug;
  const owner = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
  if (owner && owner.id !== id) return fail("این نامک قبلاً برای دسته‌بندی دیگری استفاده شده است.", 409);
  const category = await prisma.category.update({
    where: { id },
    data: { slug, nameFa: data.nameFa, nameEn: data.nameEn, descriptionFa: data.descriptionFa || null, descriptionEn: data.descriptionEn || null, icon: data.icon, sortOrder: data.sortOrder, isActive: data.isActive },
  });
  await logActivity(admin.id, "UPDATE", "category", id, { name: category.nameFa }, req);
  return ok({ category });
}

export async function DELETE(req: Request) {
  const admin = await requireAdmin("categories.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه دسته‌بندی معتبر نیست.", 400);
  const category = await prisma.category.findUnique({ where: { id }, include: { _count: { select: { products: true } } } });
  if (!category) return fail("دسته‌بندی یافت نشد.", 404);
  if (category._count.products > 0) {
    return fail("این دسته‌بندی محصول دارد. ابتدا محصولات آن را به دسته دیگری منتقل یا حذف کنید.", 409);
  }
  await prisma.category.delete({ where: { id } });
  await logActivity(admin.id, "DELETE", "category", id, { name: category.nameFa }, req);
  return ok({ ok: true });
}

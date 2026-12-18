import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/validators";
import { fail, isErrorResponse, logActivity, ok, readJson, requireAdmin, zodMessage } from "@/lib/api";
import { slugify } from "@/lib/utils";

function choicesJson(choices: { id: string; labelFa: string; labelEn: string; priceDelta: number }[]): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(choices)) as Prisma.InputJsonValue;
}

function validateProductInput(input: ReturnType<typeof productSchema.parse>) {
  const choiceIds = new Set<string>();
  for (const opt of input.options) {
    for (const c of opt.choices) {
      if (choiceIds.has(c.id)) return "شناسه گزینه‌ها در یک محصول باید یکتا باشد.";
      choiceIds.add(c.id);
    }
  }
  if (input.discountPrice !== null && input.discountPrice >= input.price) return "قیمت با تخفیف باید کمتر از قیمت اصلی باشد.";
  return null;
}

export async function POST(req: Request) {
  const admin = await requireAdmin("products.manage");
  if (isErrorResponse(admin)) return admin;
  const parsed = productSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const data = parsed.data;
  const invalid = validateProductInput(data);
  if (invalid) return fail(invalid, 400);
  const slug = data.slug || slugify(data.nameEn);
  if (!slug) return fail("نامک محصول را وارد کنید.", 400);

  const [category, slugExists, skuExists] = await Promise.all([
    prisma.category.findUnique({ where: { id: data.categoryId }, select: { id: true } }),
    prisma.product.findUnique({ where: { slug }, select: { id: true } }),
    prisma.product.findUnique({ where: { sku: data.sku }, select: { id: true } }),
  ]);
  if (!category) return fail("دسته‌بندی انتخابی یافت نشد.", 400);
  if (slugExists) return fail("این نامک قبلاً برای محصول دیگری استفاده شده است.", 409);
  if (skuExists) return fail("این کد SKU قبلاً ثبت شده است.", 409);

  const hasDefaultVariant = data.variants.some((v) => v.isDefault);
  try {
    const product = await prisma.product.create({
      data: {
        slug, nameFa: data.nameFa, nameEn: data.nameEn, descriptionFa: data.descriptionFa, descriptionEn: data.descriptionEn,
        price: data.price, discountPrice: data.discountPrice, sku: data.sku, stock: data.stock, lowStockThreshold: data.lowStockThreshold,
        isFeatured: data.isFeatured, isPublished: data.isPublished, tags: data.tags, prepTimeMinutes: data.prepTimeMinutes, categoryId: data.categoryId,
        images: { create: data.images.map((img, i) => ({ url: img.url, altFa: img.altFa || data.nameFa, altEn: img.altEn || data.nameEn, sortOrder: i })) },
        variants: { create: data.variants.map((v, i) => ({ labelFa: v.labelFa, labelEn: v.labelEn, priceDelta: v.priceDelta, isDefault: hasDefaultVariant ? v.isDefault : i === 0, sortOrder: i })) },
        options: {
          create: data.options.map((o, i) => ({
            nameFa: o.nameFa, nameEn: o.nameEn, type: o.type, required: o.required,
            maxSelect: o.type === "SINGLE" ? 1 : Math.max(1, o.maxSelect), choices: choicesJson(o.choices), sortOrder: i,
          })),
        },
      },
      select: { id: true, nameFa: true, slug: true },
    });
    if (product && data.stock <= data.lowStockThreshold) {
      await prisma.notification.create({ data: { audience: "ADMIN", type: "LOW_STOCK", titleFa: `هشدار موجودی: ${data.nameFa}`, titleEn: `Low stock: ${data.nameEn}`, bodyFa: `موجودی «${data.nameFa}» ${data.stock} عدد است.`, bodyEn: `Stock for ${data.nameEn} is ${data.stock}.`, link: `/admin/products/${product.id}` } });
    }
    await logActivity(admin.id, "CREATE", "product", product.id, { name: product.nameFa }, req);
    return ok({ product }, 201);
  } catch (error) {
    console.error("[admin:product:create]", error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail("نامک یا کد SKU تکراری است.", 409);
    return fail("ذخیره محصول انجام نشد.", 500);
  }
}

export async function PUT(req: Request) {
  const admin = await requireAdmin("products.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه محصول معتبر نیست.", 400);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const data = parsed.data;
  const invalid = validateProductInput(data);
  if (invalid) return fail(invalid, 400);

  const existing = await prisma.product.findUnique({ where: { id }, select: { id: true, slug: true } });
  if (!existing) return fail("محصول یافت نشد.", 404);
  if (data.slug !== existing.slug) {
    const slugOwner = await prisma.product.findUnique({ where: { slug: data.slug }, select: { id: true } });
    if (slugOwner && slugOwner.id !== id) return fail("این نامک قبلاً برای محصول دیگری استفاده شده است.", 409);
  }
  const skuOwner = await prisma.product.findUnique({ where: { sku: data.sku }, select: { id: true } });
  if (skuOwner && skuOwner.id !== id) return fail("این کد SKU قبلاً ثبت شده است.", 409);
  const category = await prisma.category.findUnique({ where: { id: data.categoryId }, select: { id: true } });
  if (!category) return fail("دسته‌بندی انتخابی یافت نشد.", 400);

  const hasDefaultVariant = data.variants.some((v) => v.isDefault);
  try {
    await prisma.product.update({
      where: { id },
      data: {
        slug: data.slug, nameFa: data.nameFa, nameEn: data.nameEn, descriptionFa: data.descriptionFa, descriptionEn: data.descriptionEn,
        price: data.price, discountPrice: data.discountPrice, sku: data.sku, stock: data.stock, lowStockThreshold: data.lowStockThreshold,
        isFeatured: data.isFeatured, isPublished: data.isPublished, tags: data.tags, prepTimeMinutes: data.prepTimeMinutes, categoryId: data.categoryId,
        images: { deleteMany: {}, create: data.images.map((img, i) => ({ url: img.url, altFa: img.altFa || data.nameFa, altEn: img.altEn || data.nameEn, sortOrder: i })) },
        variants: { deleteMany: {}, create: data.variants.map((v, i) => ({ labelFa: v.labelFa, labelEn: v.labelEn, priceDelta: v.priceDelta, isDefault: hasDefaultVariant ? v.isDefault : i === 0, sortOrder: i })) },
        options: {
          deleteMany: {},
          create: data.options.map((o, i) => ({
            nameFa: o.nameFa, nameEn: o.nameEn, type: o.type, required: o.required,
            maxSelect: o.type === "SINGLE" ? 1 : Math.max(1, o.maxSelect), choices: choicesJson(o.choices), sortOrder: i,
          })),
        },
      },
    });
    await logActivity(admin.id, "UPDATE", "product", id, { name: data.nameFa, price: data.price, stock: data.stock }, req);
    return ok({ ok: true });
  } catch (error) {
    console.error("[admin:product:update]", error);
    return fail("به‌روزرسانی محصول انجام نشد.", 500);
  }
}

export async function DELETE(req: Request) {
  const admin = await requireAdmin("products.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه محصول معتبر نیست.", 400);
  const product = await prisma.product.findUnique({ where: { id }, select: { id: true, nameFa: true } });
  if (!product) return fail("محصول یافت نشد.", 404);
  await prisma.product.delete({ where: { id } });
  await logActivity(admin.id, "DELETE", "product", id, { name: product.nameFa }, req);
  return ok({ ok: true });
}

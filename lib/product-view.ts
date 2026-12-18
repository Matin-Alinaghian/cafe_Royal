import type { Prisma } from "@prisma/client";
import type { ProductCardData } from "@/components/product-card";

export const productCardInclude = {
  images: { orderBy: { sortOrder: "asc" }, take: 1 },
  category: { select: { slug: true, nameFa: true, nameEn: true } },
  variants: { select: { id: true } },
  options: { select: { id: true, required: true } },
  reviews: { where: { status: "APPROVED" }, select: { rating: true } },
  _count: { select: { orderItems: true } },
} satisfies Prisma.ProductInclude;

export type ProductCardRow = Prisma.ProductGetPayload<{ include: typeof productCardInclude }>;

export function toProductCard(p: ProductCardRow): ProductCardData {
  const ratings = p.reviews.map((r) => r.rating);
  return {
    id: p.id, slug: p.slug, nameFa: p.nameFa, nameEn: p.nameEn, descriptionFa: p.descriptionFa, descriptionEn: p.descriptionEn,
    price: p.price, discountPrice: p.discountPrice, stock: p.stock, isFeatured: p.isFeatured, prepTimeMinutes: p.prepTimeMinutes,
    tags: p.tags, images: p.images.map((i) => ({ url: i.url })), category: p.category,
    rating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0,
    reviewCount: ratings.length,
    hasVariants: p.variants.length > 0,
    hasRequiredOptions: p.options.some((o) => o.required),
  };
}

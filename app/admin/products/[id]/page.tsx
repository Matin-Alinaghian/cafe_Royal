import { notFound, redirect } from "next/navigation";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminPageHeader } from "@/components/admin/ui";
import { ProductForm, type ProductFormData } from "@/components/admin/product-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "ویرایش محصول" };
type Params = Promise<{ id: string }>;

export default async function AdminProductEditPage({ params }: { params: Params }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "products.manage")) return <AdminAccessDenied />;
  const { id } = await params;
  const [product, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: { sortOrder: "asc" } }, options: { orderBy: { sortOrder: "asc" } } } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, nameFa: true } }),
  ]);
  if (!product) notFound();
  const initial: ProductFormData = {
    nameFa: product.nameFa, nameEn: product.nameEn, slug: product.slug, descriptionFa: product.descriptionFa, descriptionEn: product.descriptionEn,
    price: product.price, discountPrice: product.discountPrice, sku: product.sku, stock: product.stock, lowStockThreshold: product.lowStockThreshold,
    isFeatured: product.isFeatured, isPublished: product.isPublished, tags: product.tags.join(", "), prepTimeMinutes: product.prepTimeMinutes, categoryId: product.categoryId,
    images: product.images.map((i) => ({ url: i.url, altFa: i.altFa ?? "", altEn: i.altEn ?? "" })),
    variants: product.variants.map((v) => ({ labelFa: v.labelFa, labelEn: v.labelEn, priceDelta: v.priceDelta, isDefault: v.isDefault })),
    options: product.options.map((o) => ({ nameFa: o.nameFa, nameEn: o.nameEn, type: o.type as "SINGLE" | "MULTIPLE", required: o.required, maxSelect: o.maxSelect, choices: (Array.isArray(o.choices) ? o.choices : []) as ProductFormData["options"][number]["choices"] })),
  };
  return (
    <div>
      <AdminPageHeader title={`ویرایش «${product.nameFa}»`} subtitle="تغییرات پس از ذخیره بلافاصله در منو و صفحه محصول اعمال می‌شود." />
      <ProductForm categories={categories} initial={initial} productId={product.id} />
    </div>
  );
}

import { redirect } from "next/navigation";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminPageHeader } from "@/components/admin/ui";
import { CategoriesClient } from "@/components/admin/categories-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "دسته‌بندی‌ها" };

export default async function AdminCategoriesPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "categories.manage")) return <AdminAccessDenied />;
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <div>
      <AdminPageHeader title="دسته‌بندی‌های منو" subtitle="دسته‌بندی‌هایی که در منو و فیلترهای فروشگاه نمایش داده می‌شوند را مدیریت کنید." />
      <CategoriesClient categories={categories.map((c) => ({ id: c.id, slug: c.slug, nameFa: c.nameFa, nameEn: c.nameEn, descriptionFa: c.descriptionFa ?? "", descriptionEn: c.descriptionEn ?? "", icon: c.icon, sortOrder: c.sortOrder, isActive: c.isActive, productCount: c._count.products }))} />
    </div>
  );
}

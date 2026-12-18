import { redirect } from "next/navigation";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminPageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "محصول جدید" };

export default async function AdminProductNewPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "products.manage")) return <AdminAccessDenied />;
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, nameFa: true } });
  return (
    <div>
      <AdminPageHeader title="افزودن محصول جدید" subtitle="اطلاعات محصول، تصاویر، قیمت، موجودی و گزینه‌های سفارشی‌سازی را کامل کنید." />
      <ProductForm categories={categories} />
    </div>
  );
}

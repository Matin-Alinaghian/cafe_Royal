import Link from "next/link";
import { redirect } from "next/navigation";
import Image from "next/image";
import { Pencil, Plus, Search } from "lucide-react";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminCard, AdminEmpty, AdminPageHeader } from "@/components/admin/ui";
import { ProductDeleteButton } from "@/components/admin/product-actions";
import { formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "محصولات" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default async function AdminProductsPage({ searchParams }: { searchParams: SP }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "products.manage")) return <AdminAccessDenied />;
  const sp = await searchParams;
  const q = one(sp.q).trim(); const status = one(sp.status); const category = one(sp.category);
  const page = Math.max(1, parseInt(one(sp.page) || "1", 10) || 1);
  const perPage = 12;
  const where = {
    ...(q ? { OR: [{ nameFa: { contains: q, mode: "insensitive" as const } }, { nameEn: { contains: q, mode: "insensitive" as const } }, { sku: { contains: q, mode: "insensitive" as const } }] } : {}),
    ...(status === "published" ? { isPublished: true } : status === "draft" ? { isPublished: false } : status === "low" ? { stock: { lte: 5 } } : {}),
    ...(category ? { category: { slug: category } } : {}),
  };
  const [total, products, categories] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * perPage, take: perPage, include: { category: { select: { nameFa: true, slug: true } }, images: { orderBy: { sortOrder: "asc" }, take: 1 }, _count: { select: { orderItems: true, reviews: true } } } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, nameFa: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / perPage));
  const qs = (p: number) => { const s = new URLSearchParams(); if (q) s.set("q", q); if (status) s.set("status", status); if (category) s.set("category", category); s.set("page", String(p)); return `/admin/products?${s.toString()}`; };

  return (
    <div>
      <AdminPageHeader title="مدیریت محصولات" subtitle={`${total.toLocaleString("fa-IR")} محصول — افزودن، ویرایش قیمت، موجودی و گزینه‌های محصولات`}>
        <Link href="/admin/products/new" className="btn-primary text-xs px-4 py-2.5"><Plus className="w-4 h-4" />محصول جدید</Link>
      </AdminPageHeader>

      <form className="rounded-2xl border border-line bg-white/[0.025] p-4 mb-5 grid grid-cols-1 md:grid-cols-[1fr_170px_170px_auto] gap-3 items-end" action="/admin/products">
        <div><label className="label text-[11.5px]">جستجو (نام یا SKU)</label><div className="relative"><Search className="w-4 h-4 text-muted absolute right-3 top-1/2 -translate-y-1/2" /><input name="q" defaultValue={q} className="input input-icon-start" placeholder="مثلاً لاته یا RC-001" /></div></div>
        <div><label className="label text-[11.5px]">دسته‌بندی</label><select name="category" defaultValue={category} className="input"><option value="">همه دسته‌ها</option>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.nameFa}</option>)}</select></div>
        <div><label className="label text-[11.5px]">وضعیت</label><select name="status" defaultValue={status} className="input"><option value="">همه</option><option value="published">منتشرشده</option><option value="draft">پیش‌نویس</option><option value="low">موجودی کم (≤ ۵)</option></select></div>
        <button className="btn-outline text-sm py-2.5">اعمال فیلتر</button>
      </form>

      <AdminCard className="overflow-hidden">
        {products.length === 0 ? <AdminEmpty title="محصولی یافت نشد" text="فیلترها را تغییر دهید یا محصول جدیدی بسازید." /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>محصول</th><th>دسته‌بندی</th><th>قیمت</th><th>موجودی</th><th>وضعیت</th><th>فروش</th><th className="text-end">عملیات</th></tr></thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-line bg-black/30 shrink-0">{p.images[0] && <Image src={p.images[0].url} alt={p.images[0].altFa || p.nameFa} fill sizes="44px" className="object-cover" unoptimized />}</div>
                        <div className="min-w-0"><p className="font-bold truncate">{p.nameFa}{p.isFeatured && <span className="ms-2 text-[9.5px] text-amber border border-amber/25 rounded px-1.5 py-0.5">ویژه</span>}</p><p className="text-[10.5px] text-muted mt-0.5" dir="ltr">{p.sku} · {p.nameEn}</p></div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap">{p.category.nameFa}</td>
                    <td className="whitespace-nowrap"><span className="font-bold">{formatPrice(p.discountPrice ?? p.price, "fa")}</span>{p.discountPrice !== null && <span className="block text-[10.5px] text-muted line-through">{formatPrice(p.price, "fa")}</span>}</td>
                    <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${p.stock === 0 ? "border-red-400/25 bg-red-400/10 text-red-300" : p.stock <= p.lowStockThreshold ? "border-amber/25 bg-amber/10 text-amber" : "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"}`}>{p.stock === 0 ? "ناموجود" : `${p.stock.toLocaleString("fa-IR")} عدد`}</span></td>
                    <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${p.isPublished ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : "border-white/10 bg-white/5 text-muted"}`}>{p.isPublished ? "منتشرشده" : "پیش‌نویس"}</span></td>
                    <td className="text-[11.5px] text-muted whitespace-nowrap">{p._count.orderItems.toLocaleString("fa-IR")} سفارش</td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        <Link href={`/admin/products/${p.id}`} className="w-8 h-8 rounded-lg border border-line grid place-items-center text-muted hover:text-amber hover:border-amber/40 transition" title="ویرایش"><Pencil className="w-3.5 h-3.5" /></Link>
                        <ProductDeleteButton id={p.id} name={p.nameFa} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
      {pages > 1 && <div className="flex items-center justify-center gap-2 mt-5">{Array.from({ length: pages }, (_, i) => i + 1).map((p) => <Link key={p} href={qs(p)} className={`w-9 h-9 rounded-xl border grid place-items-center text-xs font-bold ${p === page ? "border-amber bg-amber/12 text-amber" : "border-line text-muted hover:text-cream"}`}>{p.toLocaleString("fa-IR")}</Link>)}</div>}
    </div>
  );
}

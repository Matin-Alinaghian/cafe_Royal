import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminCard, AdminEmpty, AdminPageHeader } from "@/components/admin/ui";
import { formatDate, formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "مشتریان" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default async function AdminCustomersPage({ searchParams }: { searchParams: SP }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "customers.view")) return <AdminAccessDenied />;
  const sp = await searchParams;
  const q = one(sp.q).trim(); const page = Math.max(1, parseInt(one(sp.page) || "1", 10) || 1); const perPage = 15;
  const where = q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { phone: { contains: q } }] } : {};
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * perPage, take: perPage, include: { _count: { select: { orders: true, reservations: true, addresses: true } } } }),
  ]);
  const totals = await prisma.order.groupBy({ by: ["userId"], where: { userId: { in: users.map((u) => u.id) }, paymentStatus: "PAID", status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { total: true } });
  const totalOf = (id: string) => totals.find((t) => t.userId === id)?._sum.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const qs = (p: number) => { const s = new URLSearchParams(); if (q) s.set("q", q); s.set("page", String(p)); return `/admin/customers?${s.toString()}`; };
  return (
    <div>
      <AdminPageHeader title="مشتریان" subtitle={`${total.toLocaleString("fa-IR")} حساب کاربری ثبت شده در کافه رویال`} />
      <form action="/admin/customers" className="rounded-2xl border border-line bg-white/[0.025] p-4 mb-5 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[220px]"><label className="label text-[11.5px]">جستجو (نام، ایمیل یا موبایل)</label><div className="relative"><Search className="w-4 h-4 text-muted absolute right-3 top-1/2 -translate-y-1/2" /><input name="q" defaultValue={q} className="input input-icon-start" placeholder="مثلاً سارا یا sara@example.com" /></div></div>
        <button className="btn-outline text-sm py-2.5">جستجو</button>
      </form>
      <AdminCard className="overflow-hidden">
        {users.length === 0 ? <AdminEmpty title="مشتری‌ای یافت نشد" /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>مشتری</th><th>موبایل</th><th>سفارش‌ها</th><th>مجموع خرید (پرداخت‌شده)</th><th>رزروها</th><th>امتیاز</th><th>عضویت</th><th>وضعیت</th><th></th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><div className="flex items-center gap-2.5"><span className="w-8 h-8 rounded-full bg-amber/10 border border-amber/20 text-amber grid place-items-center text-xs font-black shrink-0">{u.name.trim().charAt(0)}</span><div className="min-w-0"><p className="font-bold truncate">{u.name}</p><p className="text-[10.5px] text-muted truncate" dir="ltr">{u.email}</p></div></div></td>
                    <td className="text-[11.5px]" dir="ltr">{u.phone || "—"}</td>
                    <td>{u._count.orders.toLocaleString("fa-IR")}</td>
                    <td className="whitespace-nowrap font-bold">{formatPrice(totalOf(u.id), "fa")}</td>
                    <td>{u._count.reservations.toLocaleString("fa-IR")}</td>
                    <td className="text-amber font-bold">{u.loyaltyPoints.toLocaleString("fa-IR")}</td>
                    <td className="text-[11px] text-muted whitespace-nowrap">{formatDate(u.createdAt, "fa")}</td>
                    <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${u.isActive ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : "border-red-400/25 bg-red-400/10 text-red-300"}`}>{u.isActive ? "فعال" : "غیرفعال"}</span></td>
                    <td><Link href={`/admin/customers/${u.id}`} className="btn-outline text-[11.5px] px-3 py-1.5 whitespace-nowrap">پرونده</Link></td>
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

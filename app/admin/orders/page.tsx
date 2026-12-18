import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminCard, AdminEmpty, AdminPageHeader } from "@/components/admin/ui";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/constants";
import { formatDate, formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "سفارش‌ها" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";
const badge = (color?: string) => color === "green" ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : color === "red" ? "border-red-400/25 bg-red-400/10 text-red-300" : color === "blue" || color === "cyan" ? "border-sky-400/25 bg-sky-400/10 text-sky-300" : color === "amber" ? "border-amber/25 bg-amber/10 text-amber" : "border-white/10 bg-white/5 text-muted";

export default async function AdminOrdersPage({ searchParams }: { searchParams: SP }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "orders.manage")) return <AdminAccessDenied />;
  const sp = await searchParams;
  const q = one(sp.q).trim(); const status = one(sp.status); const payment = one(sp.payment);
  const page = Math.max(1, parseInt(one(sp.page) || "1", 10) || 1);
  const perPage = 15;
  const where = {
    ...(status ? { status: status as never } : {}),
    ...(payment ? { paymentStatus: payment as never } : {}),
    ...(q ? { OR: [{ orderNumber: { contains: q, mode: "insensitive" as const } }, { customerName: { contains: q, mode: "insensitive" as const } }, { customerPhone: { contains: q } }] } : {}),
  };
  const [total, orders, pendingCount] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * perPage, take: perPage, include: { _count: { select: { items: true } } } }),
    prisma.order.count({ where: { status: "PENDING" } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / perPage));
  const qs = (p: number) => { const s = new URLSearchParams(); if (q) s.set("q", q); if (status) s.set("status", status); if (payment) s.set("payment", payment); s.set("page", String(p)); return `/admin/orders?${s.toString()}`; };

  return (
    <div>
      <AdminPageHeader title="سفارش‌ها" subtitle={`${total.toLocaleString("fa-IR")} سفارش یافت شد — ${pendingCount.toLocaleString("fa-IR")} سفارش در انتظار تایید`} />
      <form action="/admin/orders" className="rounded-2xl border border-line bg-white/[0.025] p-4 mb-5 grid grid-cols-1 md:grid-cols-[1fr_180px_180px_auto] gap-3 items-end">
        <div><label className="label text-[11.5px]">جستجو (شماره سفارش، نام یا موبایل)</label><div className="relative"><Search className="w-4 h-4 text-muted absolute right-3 top-1/2 -translate-y-1/2" /><input name="q" defaultValue={q} className="input input-icon-start" placeholder="RC-... یا ۰۹۱۲..." /></div></div>
        <div><label className="label text-[11.5px]">وضعیت سفارش</label><select name="status" defaultValue={status} className="input"><option value="">همه</option>{Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v.fa}</option>)}</select></div>
        <div><label className="label text-[11.5px]">وضعیت پرداخت</label><select name="payment" defaultValue={payment} className="input"><option value="">همه</option>{Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v.fa}</option>)}</select></div>
        <button className="btn-outline text-sm py-2.5">اعمال فیلتر</button>
      </form>
      <AdminCard className="overflow-hidden">
        {orders.length === 0 ? <AdminEmpty title="سفارشی یافت نشد" text="فیلترها را تغییر دهید." /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>شماره سفارش</th><th>مشتری</th><th>اقلام</th><th>مبلغ کل</th><th>روش پرداخت</th><th>وضعیت سفارش</th><th>وضعیت پرداخت</th><th>تاریخ ثبت</th><th></th></tr></thead>
              <tbody>
                {orders.map((o) => { const s = ORDER_STATUS_LABELS[o.status]; const p = PAYMENT_STATUS_LABELS[o.paymentStatus]; const m = PAYMENT_METHOD_LABELS[o.paymentMethod]; return (
                  <tr key={o.id}>
                    <td><Link href={`/admin/orders/${o.id}`} className="font-bold text-amber hover:underline" dir="ltr">{o.orderNumber}</Link></td>
                    <td><p className="font-semibold whitespace-nowrap">{o.customerName}</p><p className="text-[10.5px] text-muted mt-0.5" dir="ltr">{o.customerPhone}</p></td>
                    <td className="whitespace-nowrap">{o._count.items.toLocaleString("fa-IR")} قلم</td>
                    <td className="whitespace-nowrap font-bold">{formatPrice(o.total, "fa")}</td>
                    <td className="text-[11.5px] whitespace-nowrap">{m?.fa ?? o.paymentMethod}</td>
                    <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-bold whitespace-nowrap ${badge(s?.color)}`}>{s?.fa ?? o.status}</span></td>
                    <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-bold whitespace-nowrap ${badge(p?.color)}`}>{p?.fa ?? o.paymentStatus}</span></td>
                    <td className="text-[11px] text-muted whitespace-nowrap">{formatDate(o.createdAt, "fa", true)}</td>
                    <td><Link href={`/admin/orders/${o.id}`} className="btn-outline text-[11.5px] px-3 py-1.5 whitespace-nowrap">جزئیات</Link></td>
                  </tr>
                ); })}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
      {pages > 1 && <div className="flex items-center justify-center gap-2 mt-5">{Array.from({ length: pages }, (_, i) => i + 1).map((p) => <Link key={p} href={qs(p)} className={`w-9 h-9 rounded-xl border grid place-items-center text-xs font-bold ${p === page ? "border-amber bg-amber/12 text-amber" : "border-line text-muted hover:text-cream"}`}>{p.toLocaleString("fa-IR")}</Link>)}</div>}
    </div>
  );
}

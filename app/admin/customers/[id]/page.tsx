import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, CalendarDays, Gift, Mail, MapPin, Phone, ShoppingBag, Star } from "lucide-react";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminPageHeader, AdminStat } from "@/components/admin/ui";
import { ORDER_STATUS_LABELS, RESERVATION_STATUS_LABELS } from "@/lib/constants";
import { formatDate, formatPrice, formatTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "پرونده مشتری" };
type Params = Promise<{ id: string }>;

export default async function AdminCustomerDetailPage({ params }: { params: Params }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "customers.view")) return <AdminAccessDenied />;
  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] },
      orders: { orderBy: { createdAt: "desc" }, take: 30, select: { id: true, orderNumber: true, total: true, status: true, paymentStatus: true, createdAt: true, _count: { select: { items: true } } } },
      reservations: { orderBy: { date: "desc" }, take: 30, include: { table: { select: { name: true } } } },
      loyaltyTransactions: { orderBy: { createdAt: "desc" }, take: 30 },
      favorites: { take: 10, include: { product: { select: { nameFa: true, slug: true } } } },
    },
  });
  if (!user) notFound();
  const paidTotal = await prisma.order.aggregate({ _sum: { total: true }, where: { userId: user.id, paymentStatus: "PAID", status: { notIn: ["CANCELLED", "REJECTED"] } } });
  const paidOrders = user.orders.filter((o) => o.paymentStatus === "PAID" && o.status !== "CANCELLED" && o.status !== "REJECTED").length;

  return (
    <div>
      <div className="mb-4"><Link href="/admin/customers" className="btn-ghost text-xs px-2"><ArrowRight className="w-4 h-4" />بازگشت به مشتریان</Link></div>
      <AdminPageHeader title={user.name} subtitle={`عضو از ${formatDate(user.createdAt, "fa")} — ${user.isActive ? "حساب فعال" : "حساب غیرفعال"}`}>
        <a href={`mailto:${user.email}`} className="btn-outline text-xs px-4 py-2.5"><Mail className="w-4 h-4" /><span dir="ltr">{user.email}</span></a>
        {user.phone && <a href={`tel:${user.phone}`} className="btn-outline text-xs px-4 py-2.5"><Phone className="w-4 h-4" /><span dir="ltr">{user.phone}</span></a>}
      </AdminPageHeader>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
        <AdminStat label="مجموع خرید (کل سفارش‌ها)" value={formatPrice(paidTotal._sum.total ?? 0, "fa")} hint={`${user.orders.length.toLocaleString("fa-IR")} سفارش اخیر`} icon={ShoppingBag} tone="green" />
        <AdminStat label="سفارش‌های پرداخت‌شده (اخیر)" value={paidOrders.toLocaleString("fa-IR")} hint="در ۳۰ سفارش آخر" icon={Star} />
        <AdminStat label="امتیاز وفاداری" value={user.loyaltyPoints.toLocaleString("fa-IR")} hint={`معادل ${formatPrice(user.loyaltyPoints * 1000, "fa")}`} icon={Gift} tone="amber" />
        <AdminStat label="رزروها" value={user.reservations.length.toLocaleString("fa-IR")} hint="در ۳۰ رزرو آخر" icon={CalendarDays} tone="blue" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-5">
        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-white/[0.025] overflow-hidden">
            <h3 className="font-extrabold text-sm p-5 pb-3">سفارش‌های مشتری</h3>
            {user.orders.length === 0 ? <p className="text-xs text-muted px-5 pb-6">هنوز سفارشی ثبت نکرده است.</p> : (
              <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>شماره</th><th>اقلام</th><th>مبلغ</th><th>سفارش</th><th>پرداخت</th><th>تاریخ</th></tr></thead><tbody>
                {user.orders.map((o) => { const s = ORDER_STATUS_LABELS[o.status]; return (
                  <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="text-amber font-bold hover:underline" dir="ltr">{o.orderNumber}</Link></td><td>{o._count.items.toLocaleString("fa-IR")} قلم</td><td className="font-bold whitespace-nowrap">{formatPrice(o.total, "fa")}</td><td><span className="text-[11px]">{s?.fa ?? o.status}</span></td><td><span className={`text-[11px] ${o.paymentStatus === "PAID" ? "text-emerald-300" : "text-muted"}`}>{o.paymentStatus === "PAID" ? "پرداخت شده" : "پرداخت نشده / دیگر"}</span></td><td className="text-[11px] text-muted whitespace-nowrap">{formatDate(o.createdAt, "fa", true)}</td></tr>
                ); })}</tbody></table></div>
            )}
          </section>
          <section className="rounded-2xl border border-line bg-white/[0.025] p-5">
            <h3 className="font-extrabold text-sm mb-4">رزروهای مشتری</h3>
            {user.reservations.length === 0 ? <p className="text-xs text-muted">هنوز رزروی ثبت نکرده است.</p> : (
              <ul className="divide-y divide-line/60">{user.reservations.map((r) => { const s = RESERVATION_STATUS_LABELS[r.status]; return (
                <li key={r.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2"><div><p className="text-[12.5px] font-bold">{formatDate(r.date, "fa")} ساعت {formatTime(r.timeSlot, "fa")} — {r.partySize.toLocaleString("fa-IR")} نفر{r.table ? ` • ${r.table.name}` : ""}</p><p className="text-[10.5px] text-muted mt-1" dir="ltr">{r.reservationNumber}</p></div><span className="text-[11px] text-muted">{s?.fa ?? r.status}</span></li>
              ); })}</ul>
            )}
          </section>
        </div>
        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-white/[0.025] p-5">
            <h3 className="font-extrabold text-sm mb-4 flex items-center gap-2"><MapPin className="w-4 h-4 text-amber" />آدرس‌های ثبت‌شده</h3>
            {user.addresses.length === 0 ? <p className="text-xs text-muted">آدرسی ثبت نشده است.</p> : <ul className="space-y-3">{user.addresses.map((a) => <li key={a.id} className="rounded-xl border border-line bg-black/15 p-3.5"><p className="text-[12.5px] font-bold">{a.label}{a.isDefault && <span className="ms-2 text-[10px] text-amber">(پیش‌فرض)</span>}</p><p className="text-[11.5px] leading-6 text-muted mt-1">{a.province}، {a.city}، {a.addressLine}</p><p className="text-[10.5px] text-muted mt-1">{a.recipientName} • <span dir="ltr">{a.phone}</span></p></li>)}</ul>}
          </section>
          <section className="rounded-2xl border border-line bg-white/[0.025] p-5">
            <h3 className="font-extrabold text-sm mb-4">تراکنش‌های امتیاز</h3>
            {user.loyaltyTransactions.length === 0 ? <p className="text-xs text-muted">تراکنشی ثبت نشده است.</p> : <ul className="space-y-2.5">{user.loyaltyTransactions.map((t) => <li key={t.id} className="flex items-center justify-between gap-3 text-[12px]"><div><p className="font-semibold">{t.reason || t.type}</p><p className="text-[10px] text-muted mt-0.5">{formatDate(t.createdAt, "fa", true)}</p></div><span className={`font-black ${t.points >= 0 ? "text-emerald-300" : "text-amber"}`}>{t.points > 0 ? "+" : ""}{t.points.toLocaleString("fa-IR")}</span></li>)}</ul>}
          </section>
          {user.favorites.length > 0 && (
            <section className="rounded-2xl border border-line bg-white/[0.025] p-5">
              <h3 className="font-extrabold text-sm mb-3">علاقه‌مندی‌ها</h3>
              <div className="flex flex-wrap gap-2">{user.favorites.map((f) => <Link key={f.product.slug} href={`/menu/${f.product.slug}`} target="_blank" className="rounded-full border border-line px-3 py-1.5 text-[11px] text-cream/80 hover:text-amber hover:border-amber/40">{f.product.nameFa}</Link>)}</div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

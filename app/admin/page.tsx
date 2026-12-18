import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowLeft, Bell, CalendarDays, CircleDollarSign, Clock, MessageSquareQuote, Package, ShoppingBag, Star, TrendingUp, Users } from "lucide-react";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminCard, AdminEmpty, AdminPageHeader, AdminStat } from "@/components/admin/ui";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, RESERVATION_STATUS_LABELS } from "@/lib/constants";
import { formatDate, formatPrice, formatTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

function startOfDay(d = new Date()) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
const faNum = (n: number) => n.toLocaleString("fa-IR");
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default async function AdminDashboardPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "dashboard.view")) return <AdminAccess />;

  const now = new Date();
  const today = startOfDay(now);
  const tomorrow = addDays(today, 1);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const chartStart = addDays(today, -6);
  const activeStatuses = { notIn: ["CANCELLED", "REJECTED"] as ("CANCELLED" | "REJECTED")[] };

  const [
    paidMonth, todayOrders, pendingOrders, todayReservations, pendingReservations, pendingReviews, lowStock, customersCount,
    chartOrders, recentOrders, topItems, latestCustomers, adminNotifications, activeProducts, recentReservations,
  ] = await Promise.all([
    prisma.order.aggregate({ _sum: { total: true }, _count: true, where: { paymentStatus: "PAID", status: activeStatuses, createdAt: { gte: monthStart } } }),
    prisma.order.count({ where: { createdAt: { gte: today, lt: tomorrow } } }),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.reservation.count({ where: { date: { gte: today, lt: tomorrow }, status: { in: ["APPROVED", "PENDING"] } } }),
    prisma.reservation.count({ where: { status: "PENDING", date: { gte: today } } }),
    prisma.review.count({ where: { status: "PENDING" } }),
    prisma.product.findMany({ where: { isPublished: true, stock: { lte: prisma.product.fields.lowStockThreshold } }, select: { id: true, nameFa: true, stock: true, lowStockThreshold: true, sku: true }, orderBy: { stock: "asc" }, take: 6 }),
    prisma.user.count(),
    prisma.order.findMany({ where: { paymentStatus: "PAID", status: activeStatuses, createdAt: { gte: chartStart } }, select: { total: true, createdAt: true } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, orderNumber: true, customerName: true, total: true, status: true, paymentStatus: true, createdAt: true } }),
    prisma.orderItem.groupBy({ by: ["productId", "nameFa"], _sum: { quantity: true, lineTotal: true }, where: { order: { status: activeStatuses } }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, name: true, email: true, loyaltyPoints: true, createdAt: true } }),
    prisma.notification.findMany({ where: { audience: "ADMIN" }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.product.count({ where: { isPublished: true } }),
    prisma.reservation.findMany({ where: { date: { gte: today } }, orderBy: [{ date: "asc" }, { timeSlot: "asc" }], take: 5, include: { table: { select: { name: true } } } }),
  ]);

  const days = Array.from({ length: 7 }, (_, i) => { const d = addDays(chartStart, i); return { d, key: dayKey(d), total: 0, count: 0 }; });
  for (const o of chartOrders) { const row = days.find((x) => x.key === dayKey(o.createdAt)); if (row) { row.total += o.total; row.count += 1; } }
  const maxDay = Math.max(...days.map((x) => x.total), 1);
  const todayRevenue = days[6]?.total ?? 0;
  const unreadAdmin = adminNotifications.filter((n) => !n.isRead).length;
  const maxTop = Math.max(...topItems.map((t) => t._sum.quantity ?? 0), 1);

  return (
    <div>
      <AdminPageHeader title={`سلام، ${admin.name} 👋`} subtitle={`امروز ${formatDate(now, "fa")} — نمای کلی فروش، سفارش‌ها و رزروهای کافه رویال`}>
        <Link href="/admin/orders?status=PENDING" className="btn-outline text-xs px-4 py-2.5">سفارش‌های در انتظار ({faNum(pendingOrders)})</Link>
        {hasPermission(admin, "reports.view") && <Link href="/admin/reports" className="btn-primary text-xs px-4 py-2.5"><TrendingUp className="w-4 h-4" />گزارش‌های فروش</Link>}
      </AdminPageHeader>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
        <AdminStat label="درآمد پرداخت‌شده امروز" value={formatPrice(todayRevenue, "fa")} hint={`${faNum(todayOrders)} سفارش ثبت‌شده امروز`} icon={CircleDollarSign} tone="green" />
        <AdminStat label="درآمد پرداخت‌شده این ماه" value={formatPrice(paidMonth._sum.total ?? 0, "fa")} hint={`${faNum(paidMonth._count)} سفارش پرداخت‌شده`} icon={TrendingUp} />
        <AdminStat label="سفارش‌های در انتظار تایید" value={faNum(pendingOrders)} hint="نیازمند بررسی و تایید" icon={ShoppingBag} tone={pendingOrders > 0 ? "amber" : "green"} />
        <AdminStat label="رزروهای امروز" value={faNum(todayReservations)} hint={`${faNum(pendingReservations)} رزرو در انتظار تایید`} icon={CalendarDays} tone="blue" />
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
        <AdminStat label="مشتریان ثبت‌نام‌شده" value={faNum(customersCount)} hint="کل حساب‌های کاربری" icon={Users} tone="purple" />
        <AdminStat label="محصولات منتشرشده" value={faNum(activeProducts)} hint={`${faNum(lowStock.length)} محصول نیازمند شارژ موجودی`} icon={Package} />
        <AdminStat label="نظرات در انتظار بررسی" value={faNum(pendingReviews)} hint="نیازمند تایید یا رد" icon={MessageSquareQuote} tone={pendingReviews > 0 ? "amber" : "green"} />
        <AdminStat label="اعلان‌های خوانده‌نشده" value={faNum(unreadAdmin)} hint="اعلان‌های مدیریتی جدید" icon={Bell} tone={unreadAdmin > 0 ? "red" : "green"} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-5 mb-6">
        <AdminCard className="p-5">
          <div className="flex items-center justify-between mb-5"><div><h3 className="font-extrabold">فروش ۷ روز اخیر</h3><p className="text-[11px] text-muted mt-1">مجموع سفارش‌های پرداخت‌شده (به جز لغوشده و ردشده)</p></div><span className="text-[11px] text-amber rounded-full border border-amber/25 bg-amber/10 px-3 py-1">تومان</span></div>
          <div className="flex items-end gap-2 sm:gap-4 h-52 pt-6" dir="ltr">
            {days.map((x) => (
              <div key={x.key} className="flex-1 flex flex-col items-center justify-end h-full gap-2 group">
                <span className="text-[10px] text-muted opacity-0 group-hover:opacity-100 transition whitespace-nowrap">{x.total ? formatPrice(x.total, "fa") : "۰"}</span>
                <div className="w-full max-w-[46px] rounded-t-xl bg-gradient-to-t from-caramel/60 to-amber relative transition-all duration-500 hover:brightness-110" style={{ height: `${Math.max(3, Math.round((x.total / maxDay) * 100))}%` }}>
                  {x.count > 0 && <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-amber">{faNum(x.count)}</span>}
                </div>
                <span className="text-[10.5px] text-muted whitespace-nowrap">{new Intl.DateTimeFormat("fa-IR", { weekday: "short" }).format(x.d)}</span>
              </div>
            ))}
          </div>
        </AdminCard>

        <AdminCard className="p-5">
          <div className="flex items-center justify-between mb-4"><h3 className="font-extrabold">محبوب‌ترین محصولات</h3><span className="text-[11px] text-muted">بر اساس تعداد فروش</span></div>
          {topItems.length === 0 ? <AdminEmpty title="هنوز فروشی ثبت نشده است" /> : (
            <ul className="space-y-3.5">
              {topItems.map((item, i) => { const qty = item._sum.quantity ?? 0; return (
                <li key={`${item.productId}-${item.nameFa}`}>
                  <div className="flex items-center justify-between gap-3 text-[12.5px] mb-1.5"><span className="font-semibold truncate"><span className="text-amber font-black me-2">{faNum(i + 1)}.</span>{item.nameFa}</span><span className="text-muted whitespace-nowrap">{faNum(qty)} عدد • {formatPrice(item._sum.lineTotal ?? 0, "fa")}</span></div>
                  <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden"><div className="h-full rounded-full bg-gradient-to-l from-amber to-caramel" style={{ width: `${Math.max(6, (qty / maxTop) * 100)}%` }} /></div>
                </li>
              ); })}
            </ul>
          )}
        </AdminCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-5">
        <div className="space-y-5">
          <AdminCard className="overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3"><h3 className="font-extrabold">سفارش‌های اخیر</h3><Link href="/admin/orders" className="text-xs text-amber hover:underline inline-flex items-center gap-1">همه سفارش‌ها <ArrowLeft className="w-3.5 h-3.5" /></Link></div>
            {recentOrders.length === 0 ? <AdminEmpty title="هنوز سفارشی ثبت نشده است" /> : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr><th>شماره</th><th>مشتری</th><th>مبلغ</th><th>وضعیت</th><th>پرداخت</th><th>زمان</th></tr></thead>
                  <tbody>
                    {recentOrders.map((o) => { const s = ORDER_STATUS_LABELS[o.status]; const p = PAYMENT_STATUS_LABELS[o.paymentStatus]; return (
                      <tr key={o.id}>
                        <td><Link href={`/admin/orders/${o.id}`} className="font-bold text-amber hover:underline" dir="ltr">{o.orderNumber}</Link></td>
                        <td className="whitespace-nowrap">{o.customerName}</td>
                        <td className="whitespace-nowrap font-bold">{formatPrice(o.total, "fa")}</td>
                        <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-bold whitespace-nowrap ${s?.color === "green" ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : s?.color === "red" ? "border-red-400/25 bg-red-400/10 text-red-300" : "border-amber/25 bg-amber/10 text-amber"}`}>{s?.fa ?? o.status}</span></td>
                        <td className={`text-[11.5px] whitespace-nowrap ${o.paymentStatus === "PAID" ? "text-emerald-300" : "text-muted"}`}>{p?.fa ?? o.paymentStatus}</td>
                        <td className="text-[11px] text-muted whitespace-nowrap">{formatDate(o.createdAt, "fa", true)}</td>
                      </tr>
                    ); })}
                  </tbody>
                </table>
              </div>
            )}
          </AdminCard>

          <AdminCard className="p-5">
            <div className="flex items-center justify-between mb-4"><h3 className="font-extrabold">رزروهای پیش رو</h3><Link href="/admin/reservations" className="text-xs text-amber hover:underline inline-flex items-center gap-1">همه رزروها <ArrowLeft className="w-3.5 h-3.5" /></Link></div>
            {recentReservations.length === 0 ? <AdminEmpty title="رزرو پیش‌رویی وجود ندارد" /> : (
              <ul className="divide-y divide-line/60">
                {recentReservations.map((r) => { const s = RESERVATION_STATUS_LABELS[r.status]; return (
                  <li key={r.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2">
                    <div><p className="text-[13px] font-bold">{r.customerName} <span className="text-muted font-normal">• {faNum(r.partySize)} نفر{r.table ? ` • ${r.table.name}` : ""}</span></p><p className="text-[11px] text-muted mt-1">{formatDate(r.date, "fa")} ساعت {formatTime(r.timeSlot, "fa")} — <span dir="ltr">{r.reservationNumber}</span></p></div>
                    <span className={`rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${s?.color === "amber" ? "border-amber/25 bg-amber/10 text-amber" : s?.color === "green" ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : "border-white/10 bg-white/5 text-muted"}`}>{s?.fa ?? r.status}</span>
                  </li>
                ); })}
              </ul>
            )}
          </AdminCard>
        </div>

        <div className="space-y-5">
          <AdminCard className="p-5">
            <div className="flex items-center justify-between mb-4"><h3 className="font-extrabold flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber" />هشدار موجودی</h3><span className="text-[11px] text-muted">موجودی ≤ آستانه هشدار</span></div>
            {lowStock.length === 0 ? <p className="text-xs text-muted py-4 text-center">موجودی همه محصولات منتشرشده کافی است. ✅</p> : (
              <ul className="space-y-2.5">
                {lowStock.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-black/15 px-3.5 py-2.5">
                    <div className="min-w-0"><p className="text-[12.5px] font-bold truncate">{p.nameFa}</p><p className="text-[10.5px] text-muted mt-0.5" dir="ltr">{p.sku}</p></div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold border ${p.stock === 0 ? "border-red-400/25 bg-red-400/10 text-red-300" : "border-amber/25 bg-amber/10 text-amber"}`}>{p.stock === 0 ? "ناموجود" : `${faNum(p.stock)} عدد`}</span>
                  </li>
                ))}
              </ul>
            )}
            {hasPermission(admin, "products.manage") && <Link href="/admin/products" className="btn-outline w-full mt-4 text-xs py-2.5">مدیریت محصولات</Link>}
          </AdminCard>

          <AdminCard className="p-5">
            <h3 className="font-extrabold mb-4 flex items-center gap-2"><Bell className="w-4 h-4 text-amber" />اعلان‌های مدیریت</h3>
            {adminNotifications.length === 0 ? <p className="text-xs text-muted py-4 text-center">اعلانی وجود ندارد.</p> : (
              <ul className="space-y-2.5">
                {adminNotifications.map((n) => (
                  <li key={n.id} className={`rounded-xl border p-3.5 ${n.isRead ? "border-line bg-black/10" : "border-amber/25 bg-amber/[0.05]"}`}>
                    <p className="text-[12.5px] font-bold">{n.titleFa}</p><p className="text-[11.5px] text-muted leading-6 mt-1">{n.bodyFa}</p><p className="text-[10.5px] text-muted/70 mt-1.5 flex items-center gap-1"><Clock className="w-3 h-3" />{formatDate(n.createdAt, "fa", true)}</p>
                  </li>
                ))}
              </ul>
            )}
          </AdminCard>

          {hasPermission(admin, "customers.view") && (
            <AdminCard className="p-5">
              <div className="flex items-center justify-between mb-4"><h3 className="font-extrabold flex items-center gap-2"><Star className="w-4 h-4 text-amber" />مشتریان جدید</h3><Link href="/admin/customers" className="text-xs text-amber hover:underline">همه مشتریان</Link></div>
              <ul className="space-y-2.5">
                {latestCustomers.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0"><span className="w-8 h-8 rounded-full bg-amber/10 border border-amber/20 text-amber grid place-items-center text-xs font-black shrink-0">{c.name.trim().charAt(0)}</span><div className="min-w-0"><p className="text-[12.5px] font-bold truncate">{c.name}</p><p className="text-[10.5px] text-muted truncate" dir="ltr">{c.email}</p></div></div>
                    <span className="text-[10.5px] text-muted whitespace-nowrap">{formatDate(c.createdAt, "fa")}</span>
                  </li>
                ))}
              </ul>
            </AdminCard>
          )}
        </div>
      </div>
    </div>
  );
}

function AdminAccess() {
  return (
    <div className="rounded-2xl border border-amber/25 bg-amber/[0.05] p-10 text-center">
      <p className="text-3xl mb-3">🔒</p>
      <h2 className="text-lg font-extrabold">دسترسی به داشبورد مجاز نیست</h2>
      <p className="text-sm text-muted leading-7 mt-2">نقش فعلی شما اجازه مشاهده داشبورد را ندارد.</p>
    </div>
  );
}

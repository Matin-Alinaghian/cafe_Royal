import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarRange, CircleDollarSign, Download, Package, ReceiptText, ShoppingBag, TrendingUp } from "lucide-react";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminCard, AdminEmpty, AdminPageHeader, AdminStat } from "@/components/admin/ui";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "گزارش‌های فروش" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";
const validDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const dstr = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const faNum = (n: number) => n.toLocaleString("fa-IR");

export default async function AdminReportsPage({ searchParams }: { searchParams: SP }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "reports.view")) return <AdminAccessDenied />;
  const sp = await searchParams;
  const now = new Date();
  const defaultTo = dstr(now); const defaultFrom = dstr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29));
  const fromRaw = one(sp.from); const toRaw = one(sp.to);
  let from: string = validDate(fromRaw) ? fromRaw : defaultFrom;
  let to: string = validDate(toRaw) ? toRaw : defaultTo;
  const makeStart = (s: string) => new Date(`${s}T00:00:00`);
  const makeEnd = (s: string) => new Date(new Date(`${s}T00:00:00`).getTime() + 86400000);
  if (Number.isNaN(makeStart(from).getTime()) || Number.isNaN(makeEnd(to).getTime()) || makeStart(from) >= makeEnd(to)) { from = defaultFrom; to = defaultTo; }
  if ((makeEnd(to).getTime() - makeStart(from).getTime()) / 86400000 > 180) { from = defaultFrom; to = defaultTo; }
  const rangeStart = makeStart(from); const rangeEnd = makeEnd(to);

  const orders = await prisma.order.findMany({ where: { createdAt: { gte: rangeStart, lt: rangeEnd } }, select: { id: true, total: true, status: true, paymentStatus: true, paymentMethod: true, discount: true, loyaltyDiscount: true, giftCardAmount: true, shipping: true, createdAt: true, items: { select: { productId: true, nameFa: true, quantity: true, lineTotal: true } } } });
  const valid = orders.filter((o) => o.status !== "CANCELLED" && o.status !== "REJECTED");
  const paid = valid.filter((o) => o.paymentStatus === "PAID");
  const revenue = paid.reduce((s, o) => s + o.total, 0);
  const discounts = valid.reduce((s, o) => s + o.discount + o.loyaltyDiscount + o.giftCardAmount, 0);
  const avgOrder = paid.length ? Math.round(revenue / paid.length) : 0;

  const days: { key: string; label: string; orders: number; paidCount: number; revenue: number }[] = [];
  for (let t = rangeStart.getTime(); t < rangeEnd.getTime(); t += 86400000) {
    const d = new Date(t);
    days.push({ key: dstr(d), label: new Intl.DateTimeFormat("fa-IR", { month: "short", day: "numeric" }).format(d), orders: 0, paidCount: 0, revenue: 0 });
  }
  for (const o of orders) { const row = days.find((x) => x.key === dstr(o.createdAt)); if (row) { row.orders += 1; if (o.paymentStatus === "PAID" && o.status !== "CANCELLED" && o.status !== "REJECTED") { row.paidCount += 1; row.revenue += o.total; } } }
  const maxRev = Math.max(...days.map((d) => d.revenue), 1);
  const shownDays = days.length > 31 ? days.slice(-31) : days;

  const statusCounts: Record<string, number> = {};
  for (const o of orders) statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
  const methodRevs: Record<string, { count: number; total: number }> = {};
  for (const o of valid) { const k = o.paymentMethod; methodRevs[k] = methodRevs[k] ?? { count: 0, total: 0 }; methodRevs[k].count += 1; methodRevs[k].total += o.total; }
  const productMap = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const o of valid) for (const it of o.items) { const key = it.productId ?? `name:${it.nameFa}`; const cur = productMap.get(key) ?? { name: it.nameFa, qty: 0, revenue: 0 }; cur.qty += it.quantity; cur.revenue += it.lineTotal; productMap.set(key, cur); }
  const topProducts = Array.from(productMap.values()).sort((a, b) => b.qty - a.qty).slice(0, 10);
  const exportHref = `/api/admin/reports/export?from=${from}&to=${to}`;

  return (
    <div>
      <AdminPageHeader title="گزارش‌های فروش" subtitle={`بازه گزارش: ${from} تا ${to} (میلادی) — همه اعداد از سفارش‌های واقعی پایگاه داده محاسبه می‌شوند.`}>
        <a href={exportHref} className="btn-primary text-xs px-4 py-2.5"><Download className="w-4 h-4" />خروجی CSV سفارش‌ها</a>
      </AdminPageHeader>

      <form action="/admin/reports" className="rounded-2xl border border-line bg-white/[0.025] p-4 mb-4 flex flex-wrap gap-3 items-end">
        <div><label className="label text-[11.5px]">از تاریخ</label><input type="date" name="from" defaultValue={from} className="input text-start" dir="ltr" /></div>
        <div><label className="label text-[11.5px]">تا تاریخ</label><input type="date" name="to" defaultValue={to} className="input text-start" dir="ltr" /></div>
        <button className="btn-outline text-sm py-2.5"><CalendarRange className="w-4 h-4" />نمایش گزارش</button>
        <div className="flex flex-wrap gap-2 ms-auto text-[11.5px]">
          <Link href={`/admin/reports?from=${dstr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6))}&to=${dstr(now)}`} className="rounded-full border border-line px-3 py-1.5 text-muted hover:text-amber">۷ روز اخیر</Link>
          <Link href={`/admin/reports?from=${dstr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29))}&to=${dstr(now)}`} className="rounded-full border border-line px-3 py-1.5 text-muted hover:text-amber">۳۰ روز اخیر</Link>
          <Link href={`/admin/reports?from=${dstr(new Date(now.getFullYear(), now.getMonth() - 2, now.getDate()))}&to=${dstr(now)}`} className="rounded-full border border-line px-3 py-1.5 text-muted hover:text-amber">۳ ماه اخیر</Link>
        </div>
      </form>
      <p className="text-[11px] text-muted mb-5 leading-6">حداکثر بازه قابل نمایش ۱۸۰ روز است. «درآمد» فقط سفارش‌های پرداخت‌شده (به جز لغوشده و ردشده) را شامل می‌شود.</p>

      <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-3 mb-6">
        <AdminStat label="درآمد پرداخت‌شده" value={formatPrice(revenue, "fa")} hint={`${faNum(paid.length)} سفارش پرداخت‌شده`} icon={CircleDollarSign} tone="green" />
        <AdminStat label="میانگین ارزش سفارش" value={formatPrice(avgOrder, "fa")} hint="بر اساس سفارش‌های پرداخت‌شده" icon={TrendingUp} />
        <AdminStat label="کل سفارش‌ها" value={faNum(orders.length)} hint={`${faNum(orders.length - valid.length)} سفارش لغو/رد شده`} icon={ShoppingBag} tone="blue" />
        <AdminStat label="تخفیف‌ها (کد، امتیاز، کارت هدیه)" value={formatPrice(discounts, "fa")} hint="روی سفارش‌های معتبر بازه" icon={ReceiptText} tone="purple" />
        <AdminStat label="اقلام فروخته‌شده" value={faNum(topProducts.reduce((s, p) => s + p.qty, 0))} hint={`${faNum(productMap.size)} محصول متمایز`} icon={Package} />
      </div>

      <AdminCard className="overflow-hidden mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 p-5 pb-3"><h3 className="font-extrabold">فروش روزانه</h3><span className="text-[11px] text-muted">{days.length > 31 ? "۳۱ روز آخر بازه نمایش داده می‌شود." : `${faNum(days.length)} روز`}</span></div>
        {orders.length === 0 ? <AdminEmpty title="در این بازه سفارشی ثبت نشده است" text="بازه تاریخ دیگری را انتخاب کنید." /> : (
          <div className="overflow-x-auto max-h-[430px] overflow-y-auto">
            <table className="data-table">
              <thead><tr><th>تاریخ</th><th>نمودار درآمد</th><th>سفارش‌ها</th><th>پرداخت‌شده</th><th>درآمد (تومان)</th></tr></thead>
              <tbody>
                {[...shownDays].reverse().map((d) => (
                  <tr key={d.key}>
                    <td className="whitespace-nowrap text-[12px]">{d.label} <span className="text-muted text-[10px]" dir="ltr">({d.key})</span></td>
                    <td className="min-w-[140px]"><div className="h-2 rounded-full bg-white/[0.06] overflow-hidden"><div className="h-full rounded-full bg-gradient-to-l from-amber to-caramel" style={{ width: `${d.revenue ? Math.max(4, (d.revenue / maxRev) * 100) : 0}%` }} /></div></td>
                    <td>{faNum(d.orders)}</td><td>{faNum(d.paidCount)}</td><td className={`whitespace-nowrap font-bold ${d.revenue ? "text-amber" : "text-muted"}`}>{formatPrice(d.revenue, "fa")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      <div className="grid lg:grid-cols-3 gap-5">
        <AdminCard className="p-5 lg:col-span-2">
          <h3 className="font-extrabold mb-4">پرفروش‌ترین محصولات بازه</h3>
          {topProducts.length === 0 ? <p className="text-xs text-muted py-6 text-center">فروشی در این بازه ثبت نشده است.</p> : (
            <div className="overflow-x-auto"><table className="data-table"><thead><tr><th>#</th><th>محصول</th><th>تعداد فروش</th><th>درآمد</th></tr></thead><tbody>
              {topProducts.map((p, i) => <tr key={p.name}><td className="text-amber font-black">{faNum(i + 1)}</td><td className="font-bold">{p.name}</td><td>{faNum(p.qty)} عدد</td><td className="font-bold whitespace-nowrap">{formatPrice(p.revenue, "fa")}</td></tr>)}
            </tbody></table></div>
          )}
        </AdminCard>
        <div className="space-y-5">
          <AdminCard className="p-5">
            <h3 className="font-extrabold mb-4">وضعیت سفارش‌ها</h3>
            {Object.keys(statusCounts).length === 0 ? <p className="text-xs text-muted">داده‌ای وجود ندارد.</p> : <ul className="space-y-2.5">{Object.entries(statusCounts).map(([k, c]) => <li key={k} className="flex items-center justify-between text-[12.5px]"><span className="text-muted">{ORDER_STATUS_LABELS[k]?.fa ?? k}</span><span className="font-bold">{faNum(c)} سفارش</span></li>)}</ul>}
          </AdminCard>
          <AdminCard className="p-5">
            <h3 className="font-extrabold mb-4">روش‌های پرداخت (سفارش‌های معتبر)</h3>
            {Object.keys(methodRevs).length === 0 ? <p className="text-xs text-muted">داده‌ای وجود ندارد.</p> : <ul className="space-y-2.5">{Object.entries(methodRevs).map(([k, v]) => <li key={k} className="flex items-center justify-between gap-3 text-[12px]"><span className="text-muted">{PAYMENT_METHOD_LABELS[k]?.fa ?? k}<span className="block text-[10px]">{faNum(v.count)} سفارش</span></span><span className="font-bold whitespace-nowrap">{formatPrice(v.total, "fa")}</span></li>)}</ul>}
          </AdminCard>
        </div>
      </div>
    </div>
  );
}

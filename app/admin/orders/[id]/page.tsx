import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, MapPin, Phone, Store, UserRound } from "lucide-react";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminPageHeader } from "@/components/admin/ui";
import { OrderActions } from "@/components/admin/order-actions";
import { FULFILLMENT_LABELS, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/constants";
import { formatDate, formatPrice } from "@/lib/utils";
import { getSiteSettings } from "@/lib/cms";

export const dynamic = "force-dynamic";
export const metadata = { title: "جزئیات سفارش" };
type Params = Promise<{ id: string }>;

export default async function AdminOrderDetailPage({ params }: { params: Params }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "orders.manage")) return <AdminAccessDenied />;
  const { id } = await params;
  const [order, settings] = await Promise.all([
    prisma.order.findUnique({ where: { id }, include: { items: true, payment: true, coupon: { select: { code: true } }, giftCard: { select: { code: true } }, user: { select: { id: true, name: true, email: true } } } }),
    getSiteSettings(),
  ]);
  if (!order) notFound();
  const s = ORDER_STATUS_LABELS[order.status]; const p = PAYMENT_STATUS_LABELS[order.paymentStatus]; const m = PAYMENT_METHOD_LABELS[order.paymentMethod]; const fl = FULFILLMENT_LABELS[order.fulfillment];
  const statusSteps = order.fulfillment === "DELIVERY" ? ["PENDING", "CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "DELIVERED"] : ["PENDING", "CONFIRMED", "PREPARING", "READY", "COMPLETED"];
  const stepIndex = statusSteps.indexOf(order.status === "COMPLETED" && order.fulfillment === "DELIVERY" ? "DELIVERED" : order.status);
  const cancelled = order.status === "CANCELLED" || order.status === "REJECTED";

  return (
    <div>
      <div className="no-print mb-4"><Link href="/admin/orders" className="btn-ghost text-xs px-2"><ArrowRight className="w-4 h-4" />بازگشت به سفارش‌ها</Link></div>
      <AdminPageHeader title={`سفارش ${order.orderNumber}`} subtitle={`ثبت‌شده در ${formatDate(order.createdAt, "fa", true)} — ${fl?.fa ?? order.fulfillment}`}>
        <span className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-bold ${s?.color === "green" ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : s?.color === "red" ? "border-red-400/25 bg-red-400/10 text-red-300" : "border-amber/25 bg-amber/10 text-amber"}`}>{s?.fa ?? order.status}</span>
        <span className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-bold ${order.paymentStatus === "PAID" ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : "border-white/10 bg-white/5 text-muted"}`}>{p?.fa ?? order.paymentStatus} — {m?.fa ?? order.paymentMethod}</span>
      </AdminPageHeader>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-5 items-start">
        <div className="space-y-5">
          <div className="print-sheet rounded-2xl border border-line bg-white/[0.025] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-line">
              <div><p className="text-[11px] text-amber font-bold mb-1">فاکتور فروش — کافه رویال</p><h3 className="text-2xl font-black">سفارش <span dir="ltr">{order.orderNumber}</span></h3><p className="text-[11.5px] text-muted mt-2">{formatDate(order.createdAt, "fa", true)}</p></div>
              <div className="text-start sm:text-end text-[11.5px] text-muted leading-6"><p>{settings.contact.addressFa}</p><p dir="ltr">{settings.contact.phone} • {settings.contact.email}</p></div>
            </div>
            {!cancelled && stepIndex >= 0 && (
              <div className="no-print py-5 border-b border-line">
                <div className="flex items-center gap-1.5">{statusSteps.map((st, i) => (
                  <div key={st} className="flex-1 flex flex-col items-center gap-2"><div className={`w-full h-1.5 rounded-full ${i <= stepIndex ? "bg-gradient-to-l from-amber to-caramel" : "bg-white/[0.07]"}`} /><span className={`text-[10px] text-center ${i <= stepIndex ? "text-amber font-bold" : "text-muted"}`}>{ORDER_STATUS_LABELS[st]?.fa ?? st}</span></div>
                ))}</div>
              </div>
            )}
            {cancelled && <div className="my-5 rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-xs text-red-200 no-print">این سفارش {order.status === "REJECTED" ? "رد" : "لغو"} شده است. موجودی و منابع استفاده‌شده به صورت خودکار آزاد شده‌اند.</div>}

            <div className="overflow-x-auto mt-5">
              <table className="w-full text-[13px]">
                <thead><tr className="text-muted text-[11px] border-b border-line"><th className="text-start py-2.5 font-semibold">محصول</th><th className="text-center py-2.5 font-semibold">تعداد</th><th className="text-end py-2.5 font-semibold">قیمت واحد</th><th className="text-end py-2.5 font-semibold">جمع</th></tr></thead>
                <tbody>
                  {order.items.map((it) => {
                    const opts = Array.isArray(it.options) ? (it.options as { labelFa?: string }[]) : [];
                    return (
                      <tr key={it.id} className="border-b border-line/60">
                        <td className="py-3 pe-3"><p className="font-bold">{it.nameFa}</p>{(it.variantLabelFa || opts.length > 0) && <p className="text-[10.5px] text-muted mt-1">{[it.variantLabelFa, ...opts.map((o) => o.labelFa)].filter(Boolean).join(" • ")}</p>}</td>
                        <td className="py-3 text-center">{it.quantity.toLocaleString("fa-IR")}</td>
                        <td className="py-3 text-end whitespace-nowrap">{formatPrice(it.unitPrice, "fa")}</td>
                        <td className="py-3 text-end whitespace-nowrap font-bold">{formatPrice(it.lineTotal, "fa")}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end mt-5">
              <dl className="w-full max-w-xs space-y-2.5 text-[12.5px]">
                <div className="flex justify-between"><dt className="text-muted">جمع محصولات</dt><dd>{formatPrice(order.subtotal, "fa")}</dd></div>
                {order.discount > 0 && <div className="flex justify-between text-emerald-300"><dt>تخفیف{order.coupon?.code ? ` (${order.coupon.code})` : ""}</dt><dd>− {formatPrice(order.discount, "fa")}</dd></div>}
                <div className="flex justify-between"><dt className="text-muted">هزینه ارسال</dt><dd>{order.shipping === 0 ? "رایگان" : formatPrice(order.shipping, "fa")}</dd></div>
                {order.loyaltyDiscount > 0 && <div className="flex justify-between text-emerald-300"><dt>تخفیف امتیاز ({order.loyaltyPointsUsed.toLocaleString("fa-IR")} امتیاز)</dt><dd>− {formatPrice(order.loyaltyDiscount, "fa")}</dd></div>}
                {order.giftCardAmount > 0 && <div className="flex justify-between text-emerald-300"><dt>کارت هدیه{order.giftCard?.code ? ` (${order.giftCard.code})` : ""}</dt><dd>− {formatPrice(order.giftCardAmount, "fa")}</dd></div>}
                <div className="hairline" />
                <div className="flex justify-between items-center pt-1"><dt className="font-bold">مبلغ قابل پرداخت</dt><dd className="text-lg font-black text-amber">{formatPrice(order.total, "fa")}</dd></div>
              </dl>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-line bg-white/[0.025] p-5">
              <h3 className="font-extrabold text-sm mb-4 flex items-center gap-2"><UserRound className="w-4 h-4 text-amber" />اطلاعات مشتری</h3>
              <dl className="space-y-3 text-[12.5px]">
                <div><dt className="text-[10.5px] text-muted mb-0.5">نام</dt><dd className="font-bold">{order.customerName}{order.userId ? <Link href={`/admin/customers/${order.userId}`} className="ms-2 text-[10.5px] text-amber font-normal hover:underline">(حساب کاربری)</Link> : <span className="ms-2 text-[10.5px] text-muted font-normal">(مهمان)</span>}</dd></div>
                <div><dt className="text-[10.5px] text-muted mb-0.5">موبایل</dt><dd className="font-bold inline-flex items-center gap-1.5" dir="ltr"><Phone className="w-3.5 h-3.5 text-amber" />{order.customerPhone}</dd></div>
                {order.customerEmail && <div><dt className="text-[10.5px] text-muted mb-0.5">ایمیل</dt><dd dir="ltr" className="text-start">{order.customerEmail}</dd></div>}
                {order.user && <div><dt className="text-[10.5px] text-muted mb-0.5">حساب</dt><dd dir="ltr" className="text-start text-muted">{order.user.email}</dd></div>}
              </dl>
            </div>
            <div className="rounded-2xl border border-line bg-white/[0.025] p-5">
              <h3 className="font-extrabold text-sm mb-4 flex items-center gap-2">{order.fulfillment === "PICKUP" ? <Store className="w-4 h-4 text-amber" /> : <MapPin className="w-4 h-4 text-amber" />}{fl?.fa ?? order.fulfillment}</h3>
              {order.fulfillment === "PICKUP" ? <p className="text-[12.5px] leading-7 text-cream/80">مشتری سفارش را حضوری از کافه دریافت می‌کند: {settings.contact.addressFa}</p> : <p className="text-[12.5px] leading-7 text-cream/80">{order.deliveryProvince}، {order.deliveryCity}، {order.deliveryAddress}{order.postalCode ? ` — کد پستی ${order.postalCode}` : ""}</p>}
              {order.notes && <div className="mt-3 rounded-xl border border-line bg-black/20 p-3"><p className="text-[10.5px] text-muted mb-1">یادداشت مشتری</p><p className="text-[12px] leading-6">{order.notes}</p></div>}
            </div>
          </div>

          {(order.payment || order.paymentStatus === "PAID") && (
            <div className="rounded-2xl border border-line bg-white/[0.025] p-5">
              <h3 className="font-extrabold text-sm mb-4">اطلاعات پرداخت</h3>
              <div className="grid sm:grid-cols-3 gap-4 text-[12.5px]">
                <div><p className="text-[10.5px] text-muted mb-1">درگاه / روش</p><p className="font-bold">{order.payment?.gateway ?? "—"} • {m?.fa ?? order.paymentMethod}</p></div>
                <div><p className="text-[10.5px] text-muted mb-1">کد مرجع (RefID)</p><p className="font-bold" dir="ltr">{order.payment?.refId ?? "—"}</p></div>
                <div><p className="text-[10.5px] text-muted mb-1">زمان پرداخت</p><p className="font-bold">{order.paidAt ? formatDate(order.paidAt, "fa", true) : "—"}</p></div>
              </div>
            </div>
          )}
        </div>

        <aside className="no-print xl:sticky xl:top-[84px] space-y-4">
          <OrderActions id={order.id} status={order.status} paymentStatus={order.paymentStatus} />
          <div className="rounded-2xl border border-line bg-white/[0.025] p-5 text-[11.5px] leading-6 text-muted">
            <p className="font-bold text-cream/85 mb-2">راهنما</p>
            <p>تایید سفارش وضعیت را به «تایید شده» می‌برد. پس از آماده‌سازی، برای سفارش‌های حضوری «آماده تحویل» و برای ارسال «در حال ارسال» را انتخاب کنید.</p>
            <p className="mt-2">پرداخت‌های نقدی یا در کافه تا زمان دریافت وجه «پرداخت نشده» می‌مانند. پس از دریافت وجه، وضعیت پرداخت را «پرداخت شده» کنید.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

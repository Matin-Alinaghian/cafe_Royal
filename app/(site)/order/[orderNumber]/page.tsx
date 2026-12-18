import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock, CreditCard, MapPin, Package, Phone, Store, XCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/auth";
import { getDictionary, getLocale } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/cms";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS, FULFILLMENT_LABELS } from "@/lib/constants";
import { formatDate, formatPrice } from "@/lib/utils";
import { PrintButton } from "@/components/order/print-button";
import { localizedMetadata } from "@/lib/page-meta";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { return localizedMetadata("جزئیات سفارش", "Order details", { robots: { index: false, follow: false } }); }

type Params = Promise<{ orderNumber: string }>;
type SP = Promise<Record<string, string | string[] | undefined>>;

function Badge({ label, color }: { label: string; color: string }) {
  const map: Record<string, string> = { amber: "bg-amber/12 text-amber border-amber/25", green: "bg-emerald-400/10 text-emerald-300 border-emerald-400/25", red: "bg-red-400/10 text-red-300 border-red-400/25", blue: "bg-sky-400/10 text-sky-300 border-sky-400/25", gray: "bg-white/5 text-muted border-white/10", purple: "bg-purple-400/10 text-purple-300 border-purple-400/25", teal: "bg-teal-400/10 text-teal-300 border-teal-400/25", cyan: "bg-cyan-400/10 text-cyan-300 border-cyan-400/25" };
  return <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${map[color] ?? map.gray}`}>{label}</span>;
}

export default async function OrderPage({ params, searchParams }: { params: Params; searchParams: SP }) {
  const [{ orderNumber }, sp, locale, session, settings] = await Promise.all([params, searchParams, getLocale(), getCustomerSession(), getSiteSettings()]);
  const t = getDictionary(locale);
  const fa = locale === "fa";
  const order = await prisma.order.findUnique({
    where: { orderNumber: decodeURIComponent(orderNumber).trim().toUpperCase() },
    include: { items: true, payment: true },
  });
  const rawKey = Array.isArray(sp.key) ? sp.key[0] : sp.key;
  const paymentParam = (Array.isArray(sp.payment) ? sp.payment[0] : sp.payment) || "";
  const allowed = Boolean(order && ((session && order.userId === session.id) || (rawKey && rawKey === order.accessToken)));

  if (!order || !allowed) {
    return (
      <div className="pt-[120px] pb-20">
        <div className="container-x max-w-xl">
          <div className="rounded-[28px] border border-line bg-white/[0.03] p-8 text-center">
            <span className="w-14 h-14 mx-auto rounded-full bg-amber/10 text-amber grid place-items-center mb-4"><CredentialIcon /></span>
            <h1 className="text-xl font-extrabold">{t.order.orderLocked}</h1>
            <p className="text-sm text-muted leading-7 mt-3">{t.order.unauthorized}</p>
            <div className="flex flex-wrap justify-center gap-3 mt-6">
              <Link href="/track" className="btn-primary">{t.order.trackTitle}</Link>
              <Link href="/login?next=/account" className="btn-outline">{t.auth.login}</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const status = ORDER_STATUS_LABELS[order.status] ?? { fa: order.status, en: order.status, color: "gray" };
  const payStatus = PAYMENT_STATUS_LABELS[order.paymentStatus] ?? { fa: order.paymentStatus, en: order.paymentStatus, color: "gray" };
  const method = PAYMENT_METHOD_LABELS[order.paymentMethod] ?? { fa: order.paymentMethod, en: order.paymentMethod };
  const fulfillment = FULFILLMENT_LABELS[order.fulfillment] ?? { fa: order.fulfillment, en: order.fulfillment };
  const paid = order.paymentStatus === "PAID";

  const banner =
    paymentParam === "success" && paid ? { tone: "ok", text: t.order.paymentSuccess } :
    paymentParam === "cancelled" ? { tone: "warn", text: t.order.paymentCancelled } :
    paymentParam === "failed" ? { tone: "bad", text: t.order.paymentFailed } :
    order.paymentStatus === "UNPAID" ? { tone: "warn", text: fa ? (order.paymentMethod === "PAY_AT_CAFE" ? t.order.cafeNote : t.order.codNote) : order.paymentMethod === "PAY_AT_CAFE" ? t.order.cafeNote : t.order.codNote } :
    order.paymentStatus === "PENDING" ? { tone: "warn", text: t.order.onlinePayNote } :
    order.status === "PENDING" ? { tone: "info", text: t.order.pendingNote } :
    null;

  return (
    <div className="pt-[108px] pb-16 print:pt-0">
      <div className="container-x max-w-5xl">
        <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link href={order.userId ? "/account?tab=orders" : "/menu"} className="text-xs text-muted hover:text-amber transition">← {order.userId ? t.account.orders : t.order.backMenu}</Link>
          <PrintButton />
        </div>

        {banner && (
          <div className={`no-print mb-5 rounded-2xl border px-5 py-4 text-sm leading-7 flex items-start gap-3 ${banner.tone === "ok" ? "border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-100" : banner.tone === "bad" ? "border-red-400/25 bg-red-400/10 text-red-100" : banner.tone === "warn" ? "border-amber/25 bg-amber/[0.07] text-amber" : "border-sky-400/25 bg-sky-400/[0.07] text-sky-100"}`}>
            {banner.tone === "ok" ? <CheckCircle2 className="w-5 h-5 shrink-0 mt-1" /> : banner.tone === "bad" ? <XCircle className="w-5 h-5 shrink-0 mt-1" /> : <Clock className="w-5 h-5 shrink-0 mt-1" />}
            <span>{banner.text}</span>
          </div>
        )}

        <div className="print-sheet rounded-[30px] border border-line bg-gradient-to-b from-card/90 to-card2/95 p-6 md:p-9">
          <div className="flex flex-wrap items-start justify-between gap-5 pb-6 border-b border-line">
            <div>
              <div className="flex items-center gap-2 text-amber text-xs font-bold mb-2"><Package className="w-4 h-4" />{t.order.confirmationTitle}</div>
              <h1 className="display text-3xl md:text-4xl">{fa ? "کافه رویال" : "Royal Coffee"}</h1>
              <p className="text-[12px] text-muted mt-2 leading-6">{fa ? settings.contact.addressFa : settings.contact.addressEn}<br /><span dir="ltr">{settings.contact.phone}</span> • <span dir="ltr">{settings.contact.email}</span></p>
            </div>
            <div className="text-start sm:text-end">
              <p className="text-[11px] text-muted">{t.order.orderNumber}</p>
              <p className="text-xl font-black text-amber" dir="ltr">{order.orderNumber}</p>
              <p className="text-[11px] text-muted mt-1.5">{formatDate(order.createdAt, locale, true)}</p>
              <div className="flex flex-wrap gap-2 mt-3 sm:justify-end"><Badge label={fa ? status.fa : status.en} color={status.color} /><Badge label={fa ? payStatus.fa : payStatus.en} color={payStatus.color} /></div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5 py-6 border-b border-line">
            <div className="rounded-2xl border border-line bg-black/15 p-4">
              <h2 className="text-sm font-extrabold mb-3 flex items-center gap-2"><Phone className="w-4 h-4 text-amber" />{t.order.customer}</h2>
              <p className="text-[13px] font-bold">{order.customerName}</p>
              <p className="text-[12.5px] text-muted mt-1" dir="ltr">{order.customerPhone}</p>
              {order.customerEmail && <p className="text-[12.5px] text-muted mt-1" dir="ltr">{order.customerEmail}</p>}
            </div>
            <div className="rounded-2xl border border-line bg-black/15 p-4">
              <h2 className="text-sm font-extrabold mb-3 flex items-center gap-2">{order.fulfillment === "PICKUP" ? <Store className="w-4 h-4 text-amber" /> : <MapPin className="w-4 h-4 text-amber" />}{fa ? fulfillment.fa : fulfillment.en}</h2>
              {order.fulfillment === "PICKUP" ? (
                <p className="text-[12.5px] text-cream/80 leading-7">{fa ? settings.contact.addressFa : settings.contact.addressEn}</p>
              ) : (
                <p className="text-[12.5px] text-cream/80 leading-7">{order.deliveryProvince}، {order.deliveryCity}، {order.deliveryAddress}{order.postalCode ? ` — ${order.postalCode}` : ""}</p>
              )}
              <p className="text-[11.5px] text-muted mt-2">{t.order.paymentMethod}: {fa ? method.fa : method.en}</p>
            </div>
          </div>

          <div className="py-6">
            <h2 className="text-sm font-extrabold mb-4">{t.order.items}</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead><tr className="text-muted text-[11.5px] border-b border-line"><th className="text-start py-2.5 font-semibold">{fa ? "محصول" : "Item"}</th><th className="text-center py-2.5 font-semibold">{t.order.qty}</th><th className="text-end py-2.5 font-semibold">{fa ? "قیمت واحد" : "Unit price"}</th><th className="text-end py-2.5 font-semibold">{fa ? "جمع" : "Total"}</th></tr></thead>
                <tbody>
                  {order.items.map((item) => {
                    const opts = Array.isArray(item.options) ? (item.options as { labelFa?: string; labelEn?: string }[]) : [];
                    return (
                      <tr key={item.id} className="border-b border-line/60">
                        <td className="py-3 pe-3">
                          <p className="font-bold">{fa ? item.nameFa : item.nameEn}</p>
                          {(item.variantLabelFa || opts.length > 0) && <p className="text-[11px] text-muted mt-1 leading-5">{[fa ? item.variantLabelFa : item.variantLabelEn, ...opts.map((o) => (fa ? o.labelFa : o.labelEn))].filter(Boolean).join(" • ")}</p>}
                        </td>
                        <td className="py-3 text-center">{item.quantity.toLocaleString(fa ? "fa-IR" : "en-US")}</td>
                        <td className="py-3 text-end whitespace-nowrap">{formatPrice(item.unitPrice, locale)}</td>
                        <td className="py-3 text-end whitespace-nowrap font-bold">{formatPrice(item.lineTotal, locale)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-3 text-[12.5px]">
              {order.notes && <div className="rounded-2xl border border-line bg-black/15 p-4"><p className="text-muted text-[11px] mb-1">{t.order.notes}</p><p className="leading-7">{order.notes}</p></div>}
              {order.payment?.refId && <div className="rounded-2xl border border-line bg-black/15 p-4"><p className="text-muted text-[11px] mb-1">{t.order.refId}</p><p className="font-bold" dir="ltr">{order.payment.refId}</p></div>}
            </div>
            <dl className="rounded-2xl border border-line bg-black/15 p-5 space-y-3 text-[13px]">
              <div className="flex justify-between gap-3"><dt className="text-muted">{t.common.subtotal}</dt><dd>{formatPrice(order.subtotal, locale)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between gap-3 text-emerald-300"><dt>{t.common.discount}</dt><dd>− {formatPrice(order.discount, locale)}</dd></div>}
              <div className="flex justify-between gap-3"><dt className="text-muted">{t.common.shipping}</dt><dd>{order.shipping === 0 ? t.common.free : formatPrice(order.shipping, locale)}</dd></div>
              {order.loyaltyDiscount > 0 && <div className="flex justify-between gap-3 text-emerald-300"><dt>{t.checkout.loyalty} ({order.loyaltyPointsUsed.toLocaleString(fa ? "fa-IR" : "en-US")})</dt><dd>− {formatPrice(order.loyaltyDiscount, locale)}</dd></div>}
              {order.giftCardAmount > 0 && <div className="flex justify-between gap-3 text-emerald-300"><dt>{t.checkout.gift}</dt><dd>− {formatPrice(order.giftCardAmount, locale)}</dd></div>}
              <div className="hairline" />
              <div className="flex justify-between gap-3 items-center"><dt className="font-bold">{t.common.total}</dt><dd className="text-lg font-black text-amber">{formatPrice(order.total, locale)}</dd></div>
              {order.loyaltyPointsEarned > 0 && <p className="text-[11px] text-muted">{fa ? "امتیاز کسب‌شده" : "Points earned"}: +{order.loyaltyPointsEarned.toLocaleString(fa ? "fa-IR" : "en-US")}</p>}
            </dl>
          </div>

          <div className="mt-7 pt-5 border-t border-line flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-muted">
            <span className="inline-flex items-center gap-1.5"><CreditCard className="w-4 h-4 text-amber" />{t.order.securePayment}</span>
            <span>{fa ? settings.footer.copyrightFa : settings.footer.copyrightEn}</span>
          </div>
        </div>

        <div className="no-print mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/menu" className="btn-primary">{t.order.backMenu}</Link>
          {order.userId ? <Link href="/account?tab=orders" className="btn-outline">{t.account.orders}</Link> : <Link href="/track" className="btn-outline">{t.order.trackTitle}</Link>}
        </div>
      </div>
    </div>
  );
}

function CredentialIcon() {
  return <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>;
}

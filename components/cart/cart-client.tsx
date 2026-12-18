"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import { useCart, useI18n } from "@/components/providers";
import { formatPrice } from "@/lib/utils";

export function CartClient({ onlineEnabled = false }: { onlineEnabled?: boolean }) {
  const { locale, t } = useI18n();
  const { items, ready, subtotal, updateQuantity, removeItem, clearCart, count } = useCart();
  const fa = locale === "fa";

  if (!ready) return <div className="py-20 text-center text-muted">{t.common.loading}</div>;
  if (items.length === 0) {
    return (
      <div className="rounded-[28px] border border-line bg-white/[0.025] py-20 px-6 text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-coffee/30 grid place-items-center text-2xl mb-4">☕</div>
        <h2 className="text-xl font-extrabold">{t.cart.empty}</h2>
        <p className="text-sm text-muted mt-2">{t.cart.emptyText}</p>
        <Link href="/menu" className="btn-primary mt-6"><ShoppingBag className="w-4 h-4" />{t.cart.startShopping}</Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
      <section className="rounded-[26px] border border-line bg-white/[0.03] p-5">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-muted">{count.toLocaleString(fa ? "fa-IR" : "en-US")} {t.cart.items}</p>
          <button onClick={clearCart} className="text-xs text-muted hover:text-red-300 inline-flex items-center gap-1.5"><Trash2 className="w-3.5 h-3.5" />{t.cart.clearCart}</button>
        </div>
        <div className="space-y-3">
          {items.map((item) => (
            <article key={item.key} className="flex flex-wrap sm:flex-nowrap gap-4 rounded-2xl border border-line bg-black/15 p-3.5">
              <div className="relative w-24 h-24 rounded-2xl overflow-hidden shrink-0 border border-line"><Image src={item.image} alt={item.nameFa} fill sizes="96px" className="object-cover" /></div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link href={`/menu/${item.slug}`} className="font-extrabold text-[15px] hover:text-amber transition">{fa ? item.nameFa : item.nameEn}</Link>
                    <p className="text-[11.5px] text-muted mt-1 leading-6">{[fa ? item.variantLabelFa : item.variantLabelEn, ...item.options.map((o) => (fa ? o.labelFa : o.labelEn))].filter(Boolean).join(" • ") || (fa ? item.nameEn : item.nameFa)}</p>
                  </div>
                  <button onClick={() => removeItem(item.key)} aria-label={t.common.remove} className="text-muted hover:text-red-300 p-1"><Trash2 className="w-4 h-4" /></button>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center rounded-xl border border-line bg-black/20 h-9">
                    <button onClick={() => updateQuantity(item.key, item.quantity - 1)} className="w-9 h-full text-amber" aria-label="Decrease"><Minus className="w-3.5 h-3.5 mx-auto" /></button>
                    <span className="w-8 text-center text-sm font-extrabold">{item.quantity.toLocaleString(fa ? "fa-IR" : "en-US")}</span>
                    <button onClick={() => updateQuantity(item.key, item.quantity + 1)} disabled={item.quantity >= 20} className="w-9 h-full text-amber disabled:opacity-30" aria-label="Increase"><Plus className="w-3.5 h-3.5 mx-auto" /></button>
                  </div>
                  <div className="text-end"><p className="text-[11px] text-muted">{formatPrice(item.unitPrice, locale)} × {item.quantity.toLocaleString(fa ? "fa-IR" : "en-US")}</p><p className="font-black text-amber">{formatPrice(item.unitPrice * item.quantity, locale)}</p></div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <aside className="rounded-[26px] border border-line bg-gradient-to-b from-card/90 to-card2/95 p-6 lg:sticky lg:top-[96px]">
        <h2 className="text-lg font-extrabold mb-4">{t.cart.summary}</h2>
        <dl className="space-y-3 text-[13px]">
          <div className="flex justify-between gap-3"><dt className="text-muted">{t.common.subtotal}</dt><dd>{formatPrice(subtotal, locale)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">{t.common.shipping}</dt><dd className="text-muted text-xs self-center">{fa ? "محاسبه در مرحله پرداخت" : "Calculated at checkout"}</dd></div>
        </dl>
        <div className="hairline my-4" />
        <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted">{t.common.total}</span><span className="text-xl font-black text-amber">{formatPrice(subtotal, locale)}</span></div>
        <Link href="/checkout" className="btn-primary w-full mt-5 py-3.5">{t.cart.checkout}{fa ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}</Link>
        <Link href="/menu" className="btn-ghost w-full mt-2 text-xs">{t.cart.continue}</Link>
        <p className="mt-4 text-[11px] text-muted flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
          {onlineEnabled ? t.cart.secure : fa ? "پرداخت نقدی هنگام تحویل یا در کافه" : "Cash on delivery or pay at the café"}
        </p>
        <div className="mt-5 rounded-2xl border border-line bg-black/15 p-4 text-[11.5px] leading-6 text-muted">
          {fa ? "کدهای تخفیف، کارت هدیه و امتیاز وفاداری را می‌توانید در مرحله پرداخت اعمال کنید." : "You can apply coupons, gift cards and loyalty points at checkout."}
        </div>
      </aside>
    </div>
  );
}

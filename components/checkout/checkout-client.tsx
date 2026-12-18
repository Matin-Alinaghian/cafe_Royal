"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CreditCard, Loader2, MapPin, Store, Tag, Ticket, Wallet } from "lucide-react";
import { useCart, useI18n, useToast } from "@/components/providers";
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FLAT } from "@/lib/constants";

type Quote = { subtotal: number; discount: number; shipping: number; freeShipping: boolean; giftCardAmount: number; loyaltyPointsUsed: number; loyaltyDiscount: number; total: number; pointsToEarn: number };
type Address = { id: string; label: string; recipientName: string; phone: string; province: string; city: string; addressLine: string; postalCode: string | null; isDefault: boolean };
type UserInfo = { name: string; email: string; phone: string | null; loyaltyPoints: number } | null;

function money(amount: number, locale: "fa" | "en") {
  const n = Math.round(amount).toLocaleString(locale === "fa" ? "fa-IR" : "en-US");
  return locale === "fa" ? `${n} تومان` : `${n} Toman`;
}

export function CheckoutClient({ user, addresses, onlineEnabled }: { user: UserInfo; addresses: Address[]; onlineEnabled: boolean }) {
  const { locale, t } = useI18n();
  const { items, ready, subtotal: localSubtotal, clearCart } = useCart();
  const { toast } = useToast();
  const router = useRouter();
  const fa = locale === "fa";

  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [fulfillment, setFulfillment] = useState<"DELIVERY" | "PICKUP">("DELIVERY");
  const [province, setProvince] = useState(defaultAddress?.province ?? "");
  const [city, setCity] = useState(defaultAddress?.city ?? "");
  const [addressLine, setAddressLine] = useState(defaultAddress?.addressLine ?? "");
  const [postalCode, setPostalCode] = useState(defaultAddress?.postalCode ?? "");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"ONLINE" | "CASH_ON_DELIVERY" | "PAY_AT_CAFE">(onlineEnabled ? "ONLINE" : "CASH_ON_DELIVERY");
  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddress?.id ?? "");
  const [couponInput, setCouponInput] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [giftInput, setGiftInput] = useState("");
  const [giftCode, setGiftCode] = useState("");
  const [useLoyalty, setUseLoyalty] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const cartPayload = useMemo(() => items.map((i) => ({ productId: i.productId, quantity: i.quantity, variantId: i.variantId, optionChoiceIds: i.optionChoiceIds })), [items]);

  const fetchQuote = useCallback(
    async (overrides?: { couponCode?: string; giftCode?: string; useLoyalty?: boolean; fulfillment?: "DELIVERY" | "PICKUP" }) => {
      if (!cartPayload.length) return;
      setQuoteBusy(true);
      try {
        const res = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: cartPayload,
            fulfillment: overrides?.fulfillment ?? fulfillment,
            couponCode: overrides?.couponCode ?? couponCode ?? null,
            giftCardCode: overrides?.giftCode ?? giftCode ?? null,
            useLoyalty: overrides?.useLoyalty ?? useLoyalty,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || t.common.error);
        setQuote(data.quote);
        setError("");
      } catch (e) {
        const message = e instanceof Error ? e.message : t.common.error;
        toast(message, "error");
        setError(message);
      } finally {
        setQuoteBusy(false);
      }
    },
    [cartPayload, fulfillment, couponCode, giftCode, useLoyalty, t.common.error, toast]
  );

  useEffect(() => {
    if (!ready) return;
    if (!cartPayload.length) {
      setQuote(null);
      return;
    }
    const timer = window.setTimeout(() => void fetchQuote(), 250);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, cartPayload, fulfillment, couponCode, giftCode, useLoyalty]);

  // Keep payment method valid for the fulfillment type.
  useEffect(() => {
    if (fulfillment === "PICKUP" && paymentMethod === "CASH_ON_DELIVERY") setPaymentMethod(onlineEnabled ? "ONLINE" : "PAY_AT_CAFE");
    if (fulfillment === "DELIVERY" && paymentMethod === "PAY_AT_CAFE") setPaymentMethod(onlineEnabled ? "ONLINE" : "CASH_ON_DELIVERY");
  }, [fulfillment, paymentMethod, onlineEnabled]);

  async function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const before = couponCode;
    setCouponCode(code);
    setQuoteBusy(true);
    try {
      const res = await fetch("/api/checkout/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: cartPayload, fulfillment, couponCode: code, giftCardCode: giftCode || null, useLoyalty }) });
      const data = await res.json();
      if (!res.ok) {
        setCouponCode(before);
        throw new Error(data.error || t.common.error);
      }
      setQuote(data.quote);
      setCouponInput("");
      toast(fa ? "کد تخفیف اعمال شد." : "Coupon applied.");
    } catch (err) {
      toast(err instanceof Error ? err.message : t.common.error, "error");
    } finally {
      setQuoteBusy(false);
    }
  }

  async function applyGift(e: React.FormEvent) {
    e.preventDefault();
    const code = giftInput.trim().toUpperCase();
    if (!code) return;
    const before = giftCode;
    setGiftCode(code);
    setQuoteBusy(true);
    try {
      const res = await fetch("/api/checkout/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: cartPayload, fulfillment, couponCode: couponCode || null, giftCardCode: code, useLoyalty }) });
      const data = await res.json();
      if (!res.ok) {
        setGiftCode(before);
        throw new Error(data.error || t.common.error);
      }
      setQuote(data.quote);
      setGiftInput("");
      toast(fa ? "کارت هدیه اعمال شد." : "Gift card applied.");
    } catch (err) {
      toast(err instanceof Error ? err.message : t.common.error, "error");
    } finally {
      setQuoteBusy(false);
    }
  }

  function pickAddress(a: Address) {
    setSelectedAddressId(a.id);
    setProvince(a.province);
    setCity(a.city);
    setAddressLine(a.addressLine);
    setPostalCode(a.postalCode ?? "");
    setPhone(a.phone);
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!cartPayload.length) return;
    if (fulfillment === "DELIVERY" && (!province.trim() || !city.trim() || !addressLine.trim())) {
      setError(fa ? "استان، شهر و آدرس کامل را وارد کنید." : "Please complete the delivery address.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name, customerPhone: phone, customerEmail: email || null, fulfillment,
          deliveryProvince: fulfillment === "DELIVERY" ? province : null, deliveryCity: fulfillment === "DELIVERY" ? city : null,
          deliveryAddress: fulfillment === "DELIVERY" ? addressLine : null, postalCode: fulfillment === "DELIVERY" ? postalCode || null : null,
          notes: notes || null, paymentMethod, items: cartPayload, couponCode: couponCode || null, giftCardCode: giftCode || null, useLoyalty,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t.common.error);
        toast(data.error || t.common.error, "error");
        if (data.orderNumber && data.accessToken) {
          // Order exists (for example, the gateway request failed) — it is cancelled and visible in the account/admin.
        }
        void fetchQuote();
        return;
      }
      const dest = `/order/${data.orderNumber}?key=${data.accessToken}`;
      clearCart();
      if (data.requiresOnlinePayment && data.paymentUrl) {
        toast(t.checkout.paymentRedirect, "info");
        window.location.href = data.paymentUrl;
        return;
      }
      toast(t.checkout.orderCreated);
      router.push(dest);
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : t.common.error;
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <div className="py-20 text-center text-muted">{t.common.loading}</div>;
  if (items.length === 0) {
    return (
      <div className="rounded-[28px] border border-line bg-white/[0.025] py-20 px-6 text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-coffee/30 grid place-items-center text-2xl mb-4">☕</div>
        <h2 className="text-xl font-extrabold">{t.cart.empty}</h2>
        <p className="text-sm text-muted mt-2">{t.checkout.emptyCart}</p>
        <Link href="/menu" className="btn-primary mt-6">{t.cart.startShopping}</Link>
      </div>
    );
  }

  return (
    <form onSubmit={placeOrder} className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
      <div className="space-y-5">
        {!user && (
          <div className="rounded-2xl border border-amber/20 bg-amber/[0.06] px-5 py-4 text-[13px] leading-7 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-cream/80">{t.checkout.loginBenefit}</span>
            <Link href={`/login?next=/checkout`} className="text-amber font-bold hover:underline">{t.checkout.login}</Link>
          </div>
        )}

        <section className="rounded-[26px] border border-line bg-white/[0.03] p-5 md:p-6">
          <h2 className="text-lg font-extrabold mb-4 flex items-center gap-2">۱. {t.checkout.contact}</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label htmlFor="co-name" className="label">{t.checkout.name} *</label><input id="co-name" required value={name} onChange={(e) => setName(e.target.value)} className="input" autoComplete="name" /></div>
            <div><label htmlFor="co-phone" className="label">{t.checkout.phone} *</label><input id="co-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} className="input text-start" dir="ltr" inputMode="tel" placeholder="09121234567" autoComplete="tel" /></div>
            <div className="sm:col-span-2"><label htmlFor="co-email" className="label">{t.checkout.email} <span className="text-muted font-normal">({t.common.optional})</span></label><input id="co-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input text-start" dir="ltr" autoComplete="email" /></div>
          </div>
        </section>

        <section className="rounded-[26px] border border-line bg-white/[0.03] p-5 md:p-6">
          <h2 className="text-lg font-extrabold mb-4">۲. {t.checkout.fulfillment}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <button type="button" onClick={() => setFulfillment("DELIVERY")} className={`rounded-2xl border p-4 text-start transition ${fulfillment === "DELIVERY" ? "border-amber bg-amber/10" : "border-line hover:border-amber/40"}`}>
              <span className="flex items-center justify-between gap-2 font-bold text-sm"><span className="inline-flex items-center gap-2"><MapPin className="w-4 h-4 text-amber" />{t.checkout.delivery}</span>{fulfillment === "DELIVERY" && <Check className="w-4 h-4 text-amber" />}</span>
              <span className="block text-[11px] text-muted mt-1.5 leading-6">{fa ? `ارسال با پیک؛ رایگان برای سفارش‌های بالای ${FREE_SHIPPING_THRESHOLD.toLocaleString("fa-IR")} تومان` : `Courier delivery; free over ${FREE_SHIPPING_THRESHOLD.toLocaleString("en-US")} Toman`}</span>
            </button>
            <button type="button" onClick={() => setFulfillment("PICKUP")} className={`rounded-2xl border p-4 text-start transition ${fulfillment === "PICKUP" ? "border-amber bg-amber/10" : "border-line hover:border-amber/40"}`}>
              <span className="flex items-center justify-between gap-2 font-bold text-sm"><span className="inline-flex items-center gap-2"><Store className="w-4 h-4 text-amber" />{t.checkout.pickup}</span>{fulfillment === "PICKUP" && <Check className="w-4 h-4 text-amber" />}</span>
              <span className="block text-[11px] text-muted mt-1.5 leading-6">{fa ? "دریافت از کافه، بدون هزینه ارسال" : "Collect at the café, no delivery fee"}</span>
            </button>
          </div>

          {fulfillment === "DELIVERY" && (
            <div className="mt-5 space-y-4">
              {addresses.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {addresses.map((a) => (
                    <button key={a.id} type="button" onClick={() => pickAddress(a)} className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${selectedAddressId === a.id ? "border-amber bg-amber/10 text-amber" : "border-line text-muted hover:text-cream"}`}>
                      {a.label} — {a.city}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-4">
                <div><label htmlFor="co-province" className="label">{t.checkout.province} *</label><input id="co-province" value={province} onChange={(e) => setProvince(e.target.value)} className="input" autoComplete="address-level1" /></div>
                <div><label htmlFor="co-city" className="label">{t.checkout.city} *</label><input id="co-city" value={city} onChange={(e) => setCity(e.target.value)} className="input" autoComplete="address-level2" /></div>
                <div className="sm:col-span-2"><label htmlFor="co-address" className="label">{t.checkout.address} *</label><textarea id="co-address" rows={2} value={addressLine} onChange={(e) => setAddressLine(e.target.value)} className="input resize-none" autoComplete="street-address" /></div>
                <div><label htmlFor="co-postal" className="label">{t.checkout.postal}</label><input id="co-postal" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="input text-start" dir="ltr" inputMode="numeric" autoComplete="postal-code" /></div>
              </div>
            </div>
          )}

          <div className="mt-5">
            <label htmlFor="co-notes" className="label">{t.checkout.notes} <span className="text-muted font-normal">({t.common.optional})</span></label>
            <textarea id="co-notes" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} className="input resize-none" placeholder={t.checkout.notesPlaceholder} />
          </div>
        </section>

        <section className="rounded-[26px] border border-line bg-white/[0.03] p-5 md:p-6">
          <h2 className="text-lg font-extrabold mb-4">۳. {t.checkout.payment}</h2>
          <div className="space-y-2.5">
            {onlineEnabled && (
              <PaymentOption active={paymentMethod === "ONLINE"} onClick={() => setPaymentMethod("ONLINE")} icon={<CreditCard className="w-4 h-4" />} title={t.checkout.online} note={t.checkout.onlineNote} />
            )}
            {!onlineEnabled && (
              <div className="rounded-2xl border border-dashed border-line p-4 text-xs leading-6 text-muted">
                <span className="inline-flex items-center gap-2 font-bold text-cream/80"><CreditCard className="w-4 h-4 text-amber" />{t.checkout.online}</span>
                <p className="mt-1.5">{t.checkout.onlineUnavailable}</p>
              </div>
            )}
            {fulfillment === "DELIVERY" && <PaymentOption active={paymentMethod === "CASH_ON_DELIVERY"} onClick={() => setPaymentMethod("CASH_ON_DELIVERY")} icon={<Wallet className="w-4 h-4" />} title={t.checkout.cod} note={t.checkout.codNote} />}
            {fulfillment === "PICKUP" && <PaymentOption active={paymentMethod === "PAY_AT_CAFE"} onClick={() => setPaymentMethod("PAY_AT_CAFE")} icon={<Store className="w-4 h-4" />} title={t.checkout.payAtCafe} note={t.checkout.cafeNote} />}
          </div>
        </section>
      </div>

      <aside className="rounded-[26px] border border-line bg-gradient-to-b from-card/90 to-card2/95 p-5 md:p-6 lg:sticky lg:top-[96px]">
        <h2 className="text-lg font-extrabold mb-4">{t.checkout.summary}</h2>
        <div className="space-y-3 max-h-[260px] overflow-y-auto pe-1">
          {items.map((item) => (
            <div key={item.key} className="flex gap-3 items-center">
              <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-line"><Image src={item.image} alt={item.nameFa} fill sizes="56px" className="object-cover" /></div>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-bold truncate">{fa ? item.nameFa : item.nameEn}</p>
                <p className="text-[11px] text-muted mt-0.5">{(item.quantity).toLocaleString(fa ? "fa-IR" : "en-US")} × {money(item.unitPrice, locale)}</p>
              </div>
              <span className="text-xs font-bold text-amber whitespace-nowrap">{money(item.unitPrice * item.quantity, locale)}</span>
            </div>
          ))}
        </div>

        <div className="hairline my-4" />

        <div className="space-y-4">
          <div>
            <label htmlFor="coupon" className="label flex items-center gap-1.5"><Tag className="w-3.5 h-3.5 text-amber" />{t.checkout.coupon}</label>
            {couponCode ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-400/25 bg-emerald-400/[0.07] px-3 py-2.5 text-xs">
                <span className="font-bold text-emerald-300" dir="ltr">{couponCode}</span>
                <button type="button" onClick={() => { setCouponCode(""); }} className="text-muted hover:text-red-300">{t.checkout.removeCode}</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input id="coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} className="input text-start uppercase" dir="ltr" placeholder="WELCOME10" />
                <button type="button" onClick={applyCoupon} disabled={quoteBusy || !couponInput.trim()} className="btn-outline px-4 py-2 text-xs shrink-0">{t.checkout.couponApply}</button>
              </div>
            )}
          </div>
          <div>
            <label htmlFor="gift" className="label flex items-center gap-1.5"><Ticket className="w-3.5 h-3.5 text-amber" />{t.checkout.gift}</label>
            {giftCode ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-400/25 bg-emerald-400/[0.07] px-3 py-2.5 text-xs">
                <span className="font-bold text-emerald-300" dir="ltr">{giftCode}</span>
                <button type="button" onClick={() => setGiftCode("")} className="text-muted hover:text-red-300">{t.checkout.removeCode}</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input id="gift" value={giftInput} onChange={(e) => setGiftInput(e.target.value)} className="input text-start uppercase" dir="ltr" placeholder="ROYAL-GIFT-500" />
                <button type="button" onClick={applyGift} disabled={quoteBusy || !giftInput.trim()} className="btn-outline px-4 py-2 text-xs shrink-0">{t.checkout.couponApply}</button>
              </div>
            )}
          </div>
          {user && user.loyaltyPoints > 0 && (
            <label className="flex items-start gap-3 rounded-2xl border border-line bg-black/15 p-3.5 cursor-pointer">
              <input type="checkbox" checked={useLoyalty} onChange={(e) => setUseLoyalty(e.target.checked)} className="mt-1 accent-[var(--amber)]" />
              <span>
                <span className="block text-[12.5px] font-bold">{t.cart.useLoyalty} ({money(user.loyaltyPoints, locale)})</span>
                <span className="block text-[11px] text-muted leading-6 mt-0.5">{t.cart.loyaltyHint}</span>
              </span>
            </label>
          )}
        </div>

        <div className="hairline my-4" />

        <dl className="space-y-2.5 text-[13px]">
          <div className="flex justify-between gap-3"><dt className="text-muted">{t.common.subtotal}</dt><dd>{money(quote?.subtotal ?? localSubtotal, locale)}</dd></div>
          {(quote?.discount ?? 0) > 0 && <div className="flex justify-between gap-3 text-emerald-300"><dt>{t.common.discount}</dt><dd>− {money(quote!.discount, locale)}</dd></div>}
          <div className="flex justify-between gap-3"><dt className="text-muted">{t.common.shipping}</dt><dd>{fulfillment === "PICKUP" || quote?.freeShipping ? t.common.free : money(quote?.shipping ?? SHIPPING_FLAT, locale)}</dd></div>
          {(quote?.loyaltyDiscount ?? 0) > 0 && <div className="flex justify-between gap-3 text-emerald-300"><dt>{t.checkout.loyalty} ({quote!.loyaltyPointsUsed.toLocaleString(fa ? "fa-IR" : "en-US")})</dt><dd>− {money(quote!.loyaltyDiscount, locale)}</dd></div>}
          {(quote?.giftCardAmount ?? 0) > 0 && <div className="flex justify-between gap-3 text-emerald-300"><dt>{t.checkout.gift}</dt><dd>− {money(quote!.giftCardAmount, locale)}</dd></div>}
        </dl>
        <div className="hairline my-4" />
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted">{t.common.total}</span>
          <span className="text-xl font-black text-amber">{quoteBusy && !quote ? t.common.loading : money(quote?.total ?? localSubtotal, locale)}</span>
        </div>
        {user && <p className="text-[11px] text-muted mt-1.5">{fa ? "امتیاز قابل کسب از این سفارش" : "Points you will earn"}: {(quote?.pointsToEarn ?? 0).toLocaleString(fa ? "fa-IR" : "en-US")}</p>}
        {quote && quote.shipping > 0 && !quote.freeShipping && fulfillment === "DELIVERY" && <p className="text-[11px] text-muted mt-2">{t.cart.freeShippingProgress.replace("{amount}", money(FREE_SHIPPING_THRESHOLD - (quote.subtotal - quote.discount), locale))}</p>}
        {error && <div role="alert" className="mt-4 rounded-xl border border-red-400/25 bg-red-400/10 px-3 py-2.5 text-xs leading-6 text-red-200">{error}</div>}
        <button type="submit" disabled={busy || quoteBusy} className="btn-primary w-full mt-5 py-4 text-[15px]">
          {busy ? <><Loader2 className="w-4 h-4 animate-spin" />{paymentMethod === "ONLINE" ? t.checkout.paymentRedirect : t.checkout.placing}</> : t.checkout.placeOrder}
        </button>
        <p className="text-[11px] text-muted leading-6 mt-3 text-center">
          {t.checkout.termsPrefix} <Link href="/p/terms" className="text-amber hover:underline">{t.checkout.termsLink}</Link> {t.checkout.and} <Link href="/p/privacy" className="text-amber hover:underline">{t.checkout.privacyLink}</Link> {t.checkout.accept}
        </p>
      </aside>
    </form>
  );
}

function PaymentOption({ active, onClick, icon, title, note }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; note: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`w-full text-start rounded-2xl border p-4 transition ${active ? "border-amber bg-amber/10" : "border-line hover:border-amber/40"}`}>
      <span className="flex items-center justify-between gap-2 text-sm font-bold">
        <span className="inline-flex items-center gap-2">{icon}{title}</span>
        <span className={`w-4 h-4 rounded-full border grid place-items-center ${active ? "border-amber" : "border-white/25"}`}>{active && <span className="w-2 h-2 rounded-full bg-amber" />}</span>
      </span>
      <span className="block text-[11.5px] text-muted mt-1.5 leading-6">{note}</span>
    </button>
  );
}

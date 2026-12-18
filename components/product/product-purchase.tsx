"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Clock, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Star, Truck, Zap } from "lucide-react";
import { cartItemKey, useCart, useI18n, useToast, type CartOption } from "@/components/providers";

export type PurchaseOption = {
  id: string;
  nameFa: string;
  nameEn: string;
  type: "SINGLE" | "MULTIPLE";
  required: boolean;
  maxSelect: number;
  choices: { id: string; labelFa: string; labelEn: string; priceDelta: number }[];
};
export type PurchaseVariant = { id: string; labelFa: string; labelEn: string; priceDelta: number; isDefault: boolean };
export type PurchaseProduct = {
  id: string;
  slug: string;
  nameFa: string;
  nameEn: string;
  descriptionFa: string;
  descriptionEn: string;
  price: number;
  discountPrice: number | null;
  stock: number;
  prepTimeMinutes: number;
  sku: string;
  tags: string[];
  images: { url: string; altFa: string | null; altEn: string | null }[];
  category: { slug: string; nameFa: string; nameEn: string };
  variants: PurchaseVariant[];
  options: PurchaseOption[];
};

function money(amount: number, locale: "fa" | "en") {
  const n = Math.max(0, Math.round(amount)).toLocaleString(locale === "fa" ? "fa-IR" : "en-US");
  return locale === "fa" ? `${n} تومان` : `${n} Toman`;
}

export function ProductPurchase({ product, isFavorite = false }: { product: PurchaseProduct; isFavorite?: boolean }) {
  const { locale, t } = useI18n();
  const { addItem, setCartOpen } = useCart();
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const fa = locale === "fa";

  const [imageIndex, setImageIndex] = useState(0);
  const [fav, setFav] = useState(isFavorite);
  const [favBusy, setFavBusy] = useState(false);
  const defaultVariant = product.variants.find((v) => v.isDefault) ?? product.variants[0];
  const [variantId, setVariantId] = useState<string | null>(defaultVariant?.id ?? null);
  const [qty, setQty] = useState(1);
  const [selected, setSelected] = useState<Record<string, string[]>>(() => {
    const init: Record<string, string[]> = {};
    for (const opt of product.options) {
      if (opt.required && opt.type === "SINGLE" && opt.choices[0]) init[opt.id] = [opt.choices[0].id];
      else init[opt.id] = [];
    }
    return init;
  });

  const variant = product.variants.find((v) => v.id === variantId) ?? null;
  const basePrice = product.discountPrice ?? product.price;
  const selectedOptions = useMemo<CartOption[]>(() => {
    const list: CartOption[] = [];
    for (const opt of product.options) {
      for (const cid of selected[opt.id] ?? []) {
        const choice = opt.choices.find((c) => c.id === cid);
        if (choice) list.push({ groupId: opt.id, nameFa: opt.nameFa, nameEn: opt.nameEn, choiceId: choice.id, labelFa: choice.labelFa, labelEn: choice.labelEn, priceDelta: choice.priceDelta });
      }
    }
    return list;
  }, [product.options, selected]);
  const unitPrice = basePrice + (variant?.priceDelta ?? 0) + selectedOptions.reduce((s, o) => s + o.priceDelta, 0);
  const images = product.images.length ? product.images : [{ url: "/images/cappuccino.webp", altFa: product.nameFa, altEn: product.nameEn }];
  const currentImage = images[Math.min(imageIndex, images.length - 1)];
  const soldOut = product.stock <= 0;
  const effective = basePrice;
  const off = product.discountPrice ? Math.round(((product.price - product.discountPrice) / product.price) * 100) : 0;
  const name = fa ? product.nameFa : product.nameEn;

  function toggleChoice(opt: PurchaseOption, choiceId: string) {
    setSelected((prev) => {
      const current = prev[opt.id] ?? [];
      if (opt.type === "SINGLE") return { ...prev, [opt.id]: [choiceId] };
      if (current.includes(choiceId)) return { ...prev, [opt.id]: current.filter((id) => id !== choiceId) };
      if (current.length >= opt.maxSelect) {
        toast(fa ? `حداکثر ${opt.maxSelect} گزینه برای «${opt.nameFa}» می‌توانید انتخاب کنید.` : `You can pick up to ${opt.maxSelect} for ${opt.nameEn}.`, "info");
        return prev;
      }
      return { ...prev, [opt.id]: [...current, choiceId] };
    });
  }

  function validate(): string | null {
    for (const opt of product.options) {
      if (opt.required && (selected[opt.id]?.length ?? 0) === 0) return fa ? `انتخاب «${opt.nameFa}» الزامی است.` : `${opt.nameEn} is required.`;
    }
    if (soldOut) return t.product.outOfStock;
    if (qty > product.stock) return fa ? `فقط ${product.stock} عدد موجود است.` : `Only ${product.stock} left.`;
    return null;
  }

  function add(goCheckout: boolean) {
    const error = validate();
    if (error) {
      toast(error, "error");
      return;
    }
    const choiceIds = selectedOptions.map((o) => o.choiceId);
    addItem(
      {
        key: cartItemKey(product.id, variantId, choiceIds),
        productId: product.id,
        slug: product.slug,
        nameFa: product.nameFa,
        nameEn: product.nameEn,
        image: images[0].url,
        unitPrice,
        quantity: qty,
        variantId,
        variantLabelFa: variant?.labelFa ?? null,
        variantLabelEn: variant?.labelEn ?? null,
        optionChoiceIds: choiceIds,
        options: selectedOptions,
      },
      qty
    );
    toast(`${name} — ${t.product.addedToCart}`);
    if (goCheckout) router.push("/checkout");
    else setCartOpen(true);
  }

  async function toggleFavorite() {
    if (favBusy) return;
    setFavBusy(true);
    try {
      const res = await fetch("/api/favorites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: product.id }) });
      if (res.status === 401) {
        toast(t.product.favoriteLogin, "info");
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      setFav(Boolean(data.favorited));
      toast(data.favorited ? (fa ? "به علاقه‌مندی‌ها اضافه شد" : "Added to favorites") : fa ? "از علاقه‌مندی‌ها حذف شد" : "Removed from favorites");
    } catch (error) {
      toast(error instanceof Error ? error.message : t.common.error, "error");
    } finally {
      setFavBusy(false);
    }
  }

  return (
    <div id="order" className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-start scroll-mt-28">
      <div>
        <div className="relative aspect-square rounded-[30px] overflow-hidden border border-line bg-coffee/15">
          <Image src={currentImage.url} alt={(fa ? currentImage.altFa : currentImage.altEn) || name} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso/45 via-transparent to-transparent" />
          {off > 0 && <span className="absolute top-4 start-4 rounded-full bg-amber text-espresso px-3.5 py-1.5 text-xs font-black shadow-lg">{off.toLocaleString(fa ? "fa-IR" : "en-US")}٪ {t.home.off}</span>}
          <button onClick={toggleFavorite} disabled={favBusy} aria-label={t.common.favorite} aria-pressed={fav} className={`absolute top-4 end-4 w-11 h-11 rounded-full grid place-items-center border backdrop-blur-md transition ${fav ? "bg-amber text-espresso border-amber" : "bg-black/40 text-cream border-white/15 hover:text-amber hover:border-amber"}`}>
            <Heart className="w-5 h-5" fill={fav ? "currentColor" : "none"} />
          </button>
          {images.length > 1 && (
            <>
              <button onClick={() => setImageIndex((i) => (i - 1 + images.length) % images.length)} aria-label="Previous" className="absolute top-1/2 -translate-y-1/2 start-4 w-10 h-10 rounded-full bg-black/45 backdrop-blur border border-white/15 grid place-items-center hover:bg-amber hover:text-espresso transition"><ChevronLeft className="w-5 h-5" /></button>
              <button onClick={() => setImageIndex((i) => (i + 1) % images.length)} aria-label="Next" className="absolute top-1/2 -translate-y-1/2 end-4 w-10 h-10 rounded-full bg-black/45 backdrop-blur border border-white/15 grid place-items-center hover:bg-amber hover:text-espresso transition"><ChevronRight className="w-5 h-5" /></button>
            </>
          )}
        </div>
        {images.length > 1 && (
          <div className="mt-3 grid grid-cols-5 gap-2.5">
            {images.map((img, i) => (
              <button key={`${img.url}-${i}`} onClick={() => setImageIndex(i)} aria-label={`${name} ${i + 1}`} className={`relative aspect-square rounded-2xl overflow-hidden border transition ${i === imageIndex ? "border-amber ring-2 ring-amber/25" : "border-line opacity-70 hover:opacity-100"}`}>
                <Image src={img.url} alt="" fill sizes="120px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
        <div className="mt-5 grid grid-cols-3 gap-3">
          {[{ icon: Truck, fa: "ارسال سریع", en: "Fast delivery" }, { icon: ShieldCheck, fa: "پرداخت امن", en: "Secure payment" }, { icon: Clock, fa: "آماده در چند دقیقه", en: "Ready in minutes" }].map(({ icon: Icon, fa: f, en }) => (
            <div key={en} className="rounded-2xl border border-line bg-white/[0.025] px-3 py-3 flex items-center gap-2 text-[11px] text-muted">
              <Icon className="w-4 h-4 text-amber shrink-0" />
              <span className="leading-5">{fa ? f : en}</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <Link href={`/menu?category=${product.category.slug}`} className="eyebrow mb-3"><span className="w-6 h-px bg-amber/60" />{fa ? product.category.nameFa : product.category.nameEn}</Link>
        <h1 className="display text-3xl md:text-[42px] leading-[1.4] text-balance">{name}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
          <span className="inline-flex items-center gap-2"><Star className="w-4 h-4 text-amber" fill="currentColor" /></span>
          <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4 text-amber" />{t.product.prepTime}: {product.prepTimeMinutes.toLocaleString(fa ? "fa-IR" : "en-US")} {t.common.minutes}</span>
          <span className="text-xs" dir="ltr">{t.product.sku}: {product.sku}</span>
        </div>
        <p className="mt-5 text-[14.5px] leading-9 text-cream/75">{fa ? product.descriptionFa : product.descriptionEn}</p>

        <div className="mt-6 flex items-end gap-3">
          {product.discountPrice && <span className="text-muted line-through text-sm mb-1">{money(product.price, locale)}</span>}
          <span className="text-amber text-3xl font-black">{money(unitPrice, locale)}</span>
          {off > 0 && <span className="mb-1 rounded-full bg-amber/15 text-amber px-2.5 py-1 text-[11px] font-bold">{off.toLocaleString(fa ? "fa-IR" : "en-US")}٪ {t.home.off}</span>}
        </div>
        <p className={`mt-2 text-xs ${soldOut ? "text-red-400" : product.stock <= 5 ? "text-amber" : "text-emerald-400"}`}>
          {soldOut ? t.product.outOfStock : product.stock <= 5 ? `${t.product.lowStock} (${product.stock.toLocaleString(fa ? "fa-IR" : "en-US")})` : t.product.inStock}
        </p>

        <div className="hairline my-6" />

        {product.variants.length > 0 && (
          <fieldset className="mb-5">
            <legend className="text-sm font-bold mb-3">{t.product.chooseVariant}</legend>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => (
                <button key={v.id} type="button" onClick={() => setVariantId(v.id)} className={`rounded-xl border px-4 py-2.5 text-[13px] font-semibold transition ${variantId === v.id ? "border-amber bg-amber/15 text-amber" : "border-line text-cream/80 hover:border-amber/40"}`}>
                  {fa ? v.labelFa : v.labelEn}
                  {v.priceDelta > 0 && <span className="text-[11px] text-muted ms-1.5">+{money(v.priceDelta, locale)}</span>}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {product.options.map((opt) => (
          <fieldset key={opt.id} className="mb-5">
            <legend className="text-sm font-bold mb-3">
              {fa ? opt.nameFa : opt.nameEn}
              <span className="text-[11px] font-normal text-muted ms-2">{opt.required ? t.product.required : t.common.optional}{opt.type === "MULTIPLE" ? ` • ${t.product.multiple} (${opt.maxSelect})` : ""}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {opt.choices.map((c) => {
                const active = (selected[opt.id] ?? []).includes(c.id);
                return (
                  <button key={c.id} type="button" onClick={() => toggleChoice(opt, c.id)} aria-pressed={active} className={`rounded-xl border px-4 py-2.5 text-[13px] font-semibold transition ${active ? "border-amber bg-amber/15 text-amber" : "border-line text-cream/80 hover:border-amber/40"}`}>
                    {fa ? c.labelFa : c.labelEn}
                    {c.priceDelta > 0 && <span className="text-[11px] text-muted ms-1.5">+{money(c.priceDelta, locale)}</span>}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}

        <div className="flex flex-wrap items-center gap-3 mt-6">
          <div className="inline-flex items-center rounded-xl border border-line bg-black/20 h-[50px]">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="w-11 h-full text-amber disabled:opacity-30" aria-label="Decrease quantity"><Minus className="w-4 h-4 mx-auto" /></button>
            <span className="w-10 text-center font-extrabold">{qty.toLocaleString(fa ? "fa-IR" : "en-US")}</span>
            <button type="button" onClick={() => setQty((q) => Math.min(20, Math.max(product.stock, 1), q + 1))} disabled={qty >= 20 || qty >= product.stock} className="w-11 h-full text-amber disabled:opacity-30" aria-label="Increase quantity"><Plus className="w-4 h-4 mx-auto" /></button>
          </div>
          <button type="button" onClick={() => add(false)} disabled={soldOut} className="btn-outline flex-1 min-w-[170px] h-[50px]">
            <ShoppingBag className="w-4 h-4" />{t.product.addToCart}
          </button>
          <button type="button" onClick={() => add(true)} disabled={soldOut} className="btn-primary flex-1 min-w-[150px] h-[50px]">
            <Zap className="w-4 h-4" />{t.product.buyNow}
          </button>
        </div>

        {product.tags.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-muted">{t.product.tags}:</span>
            {product.tags.map((tag) => <span key={tag} className="rounded-full border border-line px-2.5 py-1 text-[11px] text-cream/70">#{tag}</span>)}
          </div>
        )}
        <p className="mt-5 text-[12px] text-muted leading-6">{t.product.reviewNote}</p>
      </div>
    </div>
  );
}

export function ReviewForm({ productId }: { productId: string }) {
  const { locale, t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const fa = locale === "fa";
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, rating, comment }) });
      if (res.status === 401) {
        toast(t.product.loginToReview, "info");
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      toast(t.product.reviewSuccess);
      setComment("");
      setRating(5);
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : t.common.error, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-[26px] border border-line bg-white/[0.03] p-6">
      <h3 className="text-lg font-extrabold mb-1">{t.product.writeReview}</h3>
      <p className="text-xs text-muted mb-4">{t.product.reviewNote}</p>
      <div className="mb-4">
        <span className="label">{t.product.rating}</span>
        <div className="flex items-center gap-1.5" dir="ltr">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} / 5`} className="p-0.5">
              <Star className={`w-7 h-7 transition ${n <= rating ? "text-amber" : "text-white/15"}`} fill="currentColor" />
            </button>
          ))}
          <span className="text-xs text-muted ms-2">{(rating).toLocaleString(fa ? "fa-IR" : "en-US")} / ۵</span>
        </div>
      </div>
      <div className="mb-4">
        <label htmlFor="review-comment" className="label">{t.product.comment}</label>
        <textarea id="review-comment" required minLength={10} maxLength={1000} rows={4} value={comment} onChange={(e) => setComment(e.target.value)} className="input resize-none" placeholder={t.product.comment} />
      </div>
      <button type="submit" disabled={busy} className="btn-primary">{busy ? t.common.loading : t.product.submitReview}</button>
    </form>
  );
}

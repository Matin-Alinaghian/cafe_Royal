"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Clock, Heart, Plus, Star } from "lucide-react";
import { useCart, useI18n, useToast, cartItemKey } from "./providers";

export type ProductCardData = {
  id: string;
  slug: string;
  nameFa: string;
  nameEn: string;
  descriptionFa: string;
  descriptionEn: string;
  price: number;
  discountPrice: number | null;
  stock: number;
  isFeatured: boolean;
  prepTimeMinutes: number;
  tags: string[];
  images: { url: string }[];
  category: { slug: string; nameFa: string; nameEn: string };
  rating: number;
  reviewCount: number;
  hasVariants: boolean;
  hasRequiredOptions: boolean;
};

export function ProductCard({
  product,
  isFavorite = false,
  className = "",
  priority = false,
}: {
  product: ProductCardData;
  isFavorite?: boolean;
  className?: string;
  /** Load the cover image eagerly (use for cards visible above the fold). */
  priority?: boolean;
}) {
  const { locale, t } = useI18n();
  const { addItem, setCartOpen } = useCart();
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const [fav, setFav] = useState(isFavorite);
  const [busy, setBusy] = useState(false);

  const name = locale === "fa" ? product.nameFa : product.nameEn;
  const description = locale === "fa" ? product.descriptionFa : product.descriptionEn;
  const image = product.images[0]?.url ?? "/images/cappuccino.webp";
  const effective = product.discountPrice ?? product.price;
  const off = product.discountPrice ? Math.round(((product.price - product.discountPrice) / product.price) * 100) : 0;
  const soldOut = product.stock <= 0;

  async function toggleFavorite(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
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
      toast(data.favorited ? t.product.addedToCart.replace(t.product.addedToCart, locale === "fa" ? "به علاقه‌مندی‌ها اضافه شد" : "Added to favorites") : locale === "fa" ? "از علاقه‌مندی‌ها حذف شد" : "Removed from favorites");
    } catch (error) {
      toast(error instanceof Error ? error.message : t.common.error, "error");
    } finally {
      setBusy(false);
    }
  }

  function quickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (soldOut) return;
    if (product.hasVariants || product.hasRequiredOptions) {
      router.push(`/menu/${product.slug}#order`);
      return;
    }
    addItem({
      key: cartItemKey(product.id, null, []),
      productId: product.id,
      slug: product.slug,
      nameFa: product.nameFa,
      nameEn: product.nameEn,
      image,
      unitPrice: effective,
      quantity: 1,
      variantId: null,
      variantLabelFa: null,
      variantLabelEn: null,
      optionChoiceIds: [],
      options: [],
    });
    toast(`${name} — ${t.product.addedToCart}`);
    setCartOpen(true);
  }

  return (
    <Link
      href={`/menu/${product.slug}`}
      className={`group relative flex flex-col overflow-hidden rounded-[26px] border border-line bg-gradient-to-b from-card/90 to-card2/95 card-hover ${className}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-coffee/20">
        <Image
          src={image}
          alt={name}
          fill
          priority={priority}
          sizes="(max-width: 640px) 90vw, (max-width: 1200px) 45vw, 300px"
          className="object-cover transition-transform duration-700 group-hover:scale-[1.07]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card2 via-transparent to-black/20" />
        <button
          onClick={toggleFavorite}
          aria-label={t.common.favorite}
          aria-pressed={fav}
          className={`absolute top-3.5 ${locale === "fa" ? "left-3.5" : "right-3.5"} w-9 h-9 rounded-full grid place-items-center border backdrop-blur-md transition ${fav ? "bg-amber text-espresso border-amber" : "bg-black/35 text-cream/85 border-white/15 hover:border-amber hover:text-amber"}`}
        >
          <Heart className="w-4 h-4" fill={fav ? "currentColor" : "none"} />
        </button>
        <div className="absolute top-3.5 start-3.5 flex flex-col gap-1.5">
          {off > 0 && <span className="rounded-full bg-amber text-espresso text-[11px] font-extrabold px-2.5 py-1 shadow-lg">{off.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")}٪ {t.home.off}</span>}
          {product.isFeatured && off === 0 && <span className="rounded-full bg-espresso/80 border border-amber/30 text-amber text-[10px] font-bold px-2.5 py-1 backdrop-blur">Royal Pick</span>}
        </div>
        {soldOut && (
          <div className="absolute inset-0 bg-black/55 grid place-items-center">
            <span className="rounded-full border border-white/20 bg-black/60 px-4 py-1.5 text-sm font-bold">{t.product.outOfStock}</span>
          </div>
        )}
      </div>

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
          <span className="rounded-full bg-white/[0.05] border border-line px-2.5 py-0.5">{locale === "fa" ? product.category.nameFa : product.category.nameEn}</span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber/80" />
            {product.prepTimeMinutes.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")} {t.common.minutes}
          </span>
        </div>
        <h3 className="mt-3 text-[17px] font-extrabold leading-7 group-hover:text-amber transition-colors">{name}</h3>
        <p className="mt-1.5 text-[12.5px] leading-6 text-muted line-clamp-2">{description}</p>

        <div className="mt-3 flex items-center gap-2 text-xs text-muted">
          <Star className="w-3.5 h-3.5 text-amber" fill="currentColor" />
          <span className="font-bold text-cream/90">{product.rating > 0 ? product.rating.toLocaleString(locale === "fa" ? "fa-IR" : "en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "—"}</span>
          {product.reviewCount > 0 && <span>({product.reviewCount.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")})</span>}
        </div>

        <div className="mt-4 pt-4 border-t border-line flex items-end justify-between gap-2">
          <div>
            {product.discountPrice && <p className="text-[11px] text-muted line-through mb-1">{formatMoney(product.price, locale)}</p>}
            <p className="text-amber font-extrabold text-[16px]">{formatMoney(effective, locale)}</p>
          </div>
          <button
            onClick={quickAdd}
            disabled={soldOut}
            aria-label={`${t.common.addToCart} — ${name}`}
            className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber to-caramel text-espresso grid place-items-center shadow-lg shadow-amber/20 hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus className="w-5 h-5" strokeWidth={2.7} />
          </button>
        </div>
      </div>
    </Link>
  );
}

function formatMoney(amount: number, locale: "fa" | "en") {
  const n = Math.round(amount).toLocaleString(locale === "fa" ? "fa-IR" : "en-US");
  return locale === "fa" ? `${n} تومان` : `${n} Toman`;
}

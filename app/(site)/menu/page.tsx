import type { Metadata } from "next";
import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getLocale, getDictionary } from "@/lib/i18n";
import { getCustomerSession } from "@/lib/auth";
import { toProductCard, productCardInclude, type ProductCardRow } from "@/lib/product-view";
import { ProductCard } from "@/components/product-card";
import { ChoiceIcon } from "@/components/ui-server";
import { Reveal } from "@/components/ui";
import { absoluteUrl, breadcrumbLd, graphLd, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const [locale, sp] = await Promise.all([getLocale(), searchParams]);
  const fa = locale === "fa";
  const category = single(sp.category).trim();
  const cat = category
    ? await prisma.category.findFirst({ where: { slug: category, isActive: true }, select: { slug: true, nameFa: true, nameEn: true } })
    : null;
  const title = cat ? (fa ? `منو — ${cat.nameFa}` : `Menu — ${cat.nameEn}`) : fa ? "منو" : "Menu";
  const description = cat
    ? fa
      ? `منوی دسته «${cat.nameFa}» در کافه رویال؛ قهوه‌های تخصصی، نوشیدنی‌ها و دسرها با قیمت و امکان سفارش آنلاین.`
      : `The ${cat.nameEn} menu at Royal Coffee — specialty coffee, drinks and desserts with prices and online ordering.`
    : fa
      ? "منوی کامل کافه رویال؛ قهوه‌های تخصصی، نوشیدنی‌های سرد، دسرها و ساندویچ‌ها با قیمت و امکان سفارش آنلاین."
      : "The full Royal Coffee menu: specialty coffee, cold drinks, desserts and sandwiches with prices and online ordering.";
  return pageMetadata({
    locale,
    title,
    description,
    path: cat ? `/menu?category=${encodeURIComponent(cat.slug)}` : "/menu",
    image: "/images/hero-coffee.webp",
  });
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function single(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function MenuPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const locale = await getLocale();
  const t = getDictionary(locale);
  const fa = locale === "fa";
  const session = await getCustomerSession();

  const q = single(sp.q).trim().slice(0, 80);
  const category = single(sp.category).trim();
  const min = Math.max(0, Number(single(sp.min)) || 0);
  const max = Math.max(0, Number(single(sp.max)) || 0);
  const sort = single(sp.sort) || "featured";

  const [categories, rows, favoritesRows] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.product.findMany({ where: { isPublished: true }, include: productCardInclude, orderBy: { createdAt: "asc" } }),
    session ? prisma.favorite.findMany({ where: { userId: session.id }, select: { productId: true } }) : Promise.resolve([]),
  ]);
  const favorites = new Set(favoritesRows.map((f) => f.productId));

  let items = rows.map((r: ProductCardRow) => ({ card: toProductCard(r), orders: r._count.orderItems, createdAt: r.createdAt }));
  if (q) {
    const needle = q.toLowerCase();
    items = items.filter(({ card }) => [card.nameFa, card.nameEn, card.descriptionFa, card.descriptionEn, ...card.tags].some((s) => s.toLowerCase().includes(needle)));
  }
  if (category) items = items.filter(({ card }) => card.category.slug === category);
  if (min > 0) items = items.filter(({ card }) => (card.discountPrice ?? card.price) >= min);
  if (max > 0) items = items.filter(({ card }) => (card.discountPrice ?? card.price) <= max);

  switch (sort) {
    case "newest": items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()); break;
    case "price-asc": items.sort((a, b) => (a.card.discountPrice ?? a.card.price) - (b.card.discountPrice ?? b.card.price)); break;
    case "price-desc": items.sort((a, b) => (b.card.discountPrice ?? b.card.price) - (a.card.discountPrice ?? a.card.price)); break;
    case "popular": items.sort((a, b) => b.orders - a.orders); break;
    case "rating": items.sort((a, b) => b.card.rating - a.card.rating || b.card.reviewCount - a.card.reviewCount); break;
    default: items.sort((a, b) => Number(b.card.isFeatured) - Number(a.card.isFeatured) || b.orders - a.orders);
  }

  const activeCategory = categories.find((c) => c.slug === category);
  const hasFilters = Boolean(q || category || min > 0 || max > 0 || (sort && sort !== "featured"));

  const canonicalPath = activeCategory ? `/menu?category=${encodeURIComponent(activeCategory.slug)}` : "/menu";
  const jsonLd = graphLd([
    breadcrumbLd([
      { name: fa ? "خانه" : "Home", path: "/" },
      { name: activeCategory ? (fa ? `منو — ${activeCategory.nameFa}` : `Menu — ${activeCategory.nameEn}`) : fa ? "منو" : "Menu", path: canonicalPath },
    ]),
    {
      "@type": "ItemList",
      name: activeCategory ? (fa ? `منوی ${activeCategory.nameFa}` : `${activeCategory.nameEn} menu`) : fa ? "منوی کافه رویال" : "Royal Coffee menu",
      url: absoluteUrl(canonicalPath),
      numberOfItems: items.length,
      itemListElement: items.slice(0, 60).map(({ card }, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/menu/${card.slug}`),
        name: fa ? card.nameFa : card.nameEn,
      })),
    },
  ]);

  return (
    <div className="pt-[104px] pb-16">
      <JsonLd data={jsonLd} />
      <div className="container-x">
        <div className="relative overflow-hidden rounded-[32px] border border-line bg-gradient-to-br from-tone1 via-tone2 to-tone3 p-7 md:p-11">
          <div className="absolute -top-24 -end-16 w-72 h-72 rounded-full bg-amber/10 blur-3xl pointer-events-none" />
          <div className="relative max-w-2xl">
            <span className="eyebrow mb-3"><span className="w-6 h-px bg-amber/60" />{t.home.menuBadge}</span>
            <h1 className="display text-3xl md:text-[46px] text-balance">{t.menu.title}</h1>
            <p className="mt-4 text-muted text-[15px] leading-8">{t.menu.subtitle}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] gap-6 items-start">
          <aside id="search" className="glass rounded-[26px] p-5 lg:sticky lg:top-[96px] scroll-mt-28">
            <form method="GET" action="/menu" className="space-y-4">
              <div>
                <label htmlFor="menu-q" className="label">{fa ? "جستجو" : "Search"}</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-amber absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input id="menu-q" name="q" defaultValue={q} placeholder={t.menu.searchPlaceholder} className="input input-icon-start" />
                </div>
              </div>
              <div>
                <span className="label">{t.menu.categories}</span>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/menu${q ? `?q=${encodeURIComponent(q)}` : ""}${sort !== "featured" ? `${q ? "&" : "?"}sort=${sort}` : ""}`} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${!category ? "bg-amber text-espresso border-amber" : "border-line text-muted hover:text-cream hover:border-amber/40"}`}>
                    {t.common.all}
                  </Link>
                  {categories.map((c) => (
                    <Link key={c.id} href={`/menu?category=${c.slug}${q ? `&q=${encodeURIComponent(q)}` : ""}${sort !== "featured" ? `&sort=${sort}` : ""}`} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${category === c.slug ? "bg-amber text-espresso border-amber" : "border-line text-muted hover:text-cream hover:border-amber/40"}`}>
                      <ChoiceIcon name={c.icon} className="w-3.5 h-3.5" />
                      {fa ? c.nameFa : c.nameEn}
                    </Link>
                  ))}
                </div>
                {category && <input type="hidden" name="category" value={category} />}
              </div>
              <div>
                <span className="label">{t.menu.priceRange}</span>
                <div className="grid grid-cols-2 gap-2">
                  <input name="min" type="number" min={0} step={5000} defaultValue={min || ""} placeholder={t.menu.minPrice} className="input" inputMode="numeric" />
                  <input name="max" type="number" min={0} step={5000} defaultValue={max || ""} placeholder={t.menu.maxPrice} className="input" inputMode="numeric" />
                </div>
              </div>
              <div>
                <label htmlFor="menu-sort" className="label">{t.menu.sortBy}</label>
                <select id="menu-sort" name="sort" defaultValue={sort} className="input">
                  <option value="featured" className="bg-panel">{t.menu.sortFeatured}</option>
                  <option value="popular" className="bg-panel">{t.menu.sortPopular}</option>
                  <option value="newest" className="bg-panel">{t.menu.sortNewest}</option>
                  <option value="price-asc" className="bg-panel">{t.menu.sortPriceLow}</option>
                  <option value="price-desc" className="bg-panel">{t.menu.sortPriceHigh}</option>
                  <option value="rating" className="bg-panel">{fa ? "بیشترین امتیاز" : "Top rated"}</option>
                </select>
              </div>
              <button type="submit" className="btn-primary w-full"><SlidersHorizontal className="w-4 h-4" />{t.menu.filter}</button>
              {hasFilters && (
                <Link href="/menu" className="btn-ghost w-full text-xs"><X className="w-3.5 h-3.5" />{t.menu.clearFilters}</Link>
              )}
            </form>
          </aside>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <p className="text-sm text-muted">
                {t.menu.showing} <span className="text-cream font-extrabold">{items.length.toLocaleString(fa ? "fa-IR" : "en-US")}</span> {t.common.results}
                {activeCategory ? <span> • {fa ? activeCategory.nameFa : activeCategory.nameEn}</span> : null}
              </p>
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {categories.map((c) => (
                  <Link key={c.id} href={`/menu?category=${c.slug}`} className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${category === c.slug ? "bg-amber text-espresso border-amber" : "border-line text-muted hover:text-amber"}`}>
                    {fa ? c.nameFa : c.nameEn}
                  </Link>
                ))}
              </div>
            </div>
            {items.length === 0 ? (
              <div className="rounded-[28px] border border-line bg-white/[0.025] py-20 px-6 text-center">
                <div className="w-16 h-16 mx-auto rounded-full bg-coffee/30 grid place-items-center text-2xl mb-4">☕</div>
                <h2 className="text-xl font-extrabold">{t.menu.notFound}</h2>
                <p className="text-sm text-muted mt-2 leading-7">{t.menu.notFoundText}</p>
                <Link href="/menu" className="btn-outline mt-6">{t.menu.clearFilters}</Link>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-5">
                {items.map(({ card }, i) => (
                  <Reveal key={card.id} delay={Math.min(i, 8) * 0.04}>
                    <ProductCard product={card} isFavorite={favorites.has(card.id)} className="h-full" priority={i < 4} />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

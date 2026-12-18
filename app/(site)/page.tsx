import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarCheck, ShoppingBag } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/cms";
import { getDictionary, getLocale } from "@/lib/i18n";
import { getCustomerSession } from "@/lib/auth";
import { getGallery } from "@/lib/instagram";
import { ProductCard, type ProductCardData } from "@/components/product-card";
import { Reveal } from "@/components/ui";
import { ChoiceIcon, SectionHeading } from "@/components/ui-server";
import { QuickReservation, AboutSection, WhySection, TestimonialsSection, GallerySection, HomeBottomStrip, MenuIntroHeader } from "./_home/sections";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { alternates: { canonical: "/" } };
export default async function HomePage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const fa = locale === "fa";
  const session = await getCustomerSession();

  const [settings, categoryRows, productRows, reviewRows, banners, favoriteRows, instagram] = await Promise.all([
    getSiteSettings(),
    prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, include: { products: { where: { isPublished: true }, select: { id: true } } } }),
    prisma.product.findMany({
      where: { isPublished: true },
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        category: { select: { slug: true, nameFa: true, nameEn: true } },
        variants: { select: { id: true } },
        options: { select: { id: true, required: true } },
        reviews: { where: { status: "APPROVED" }, select: { rating: true } },
        _count: { select: { orderItems: true } },
      },
    }),
    prisma.review.findMany({ where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 6, include: { product: { select: { nameFa: true, nameEn: true } } } }),
    prisma.banner.findMany({ where: { placement: "home_offer", isActive: true }, orderBy: { sortOrder: "asc" } }),
    session ? prisma.favorite.findMany({ where: { userId: session.id }, select: { productId: true } }) : Promise.resolve([]),
    prisma.socialLink.findFirst({ where: { platform: "instagram", isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  const gallery = await getGallery(settings.gallery);
  const favorites = new Set(favoriteRows.map((f) => f.productId));

  const toCard = (p: (typeof productRows)[number]): ProductCardData => {
    const ratings = p.reviews.map((r) => r.rating);
    const rating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
    return {
      id: p.id, slug: p.slug, nameFa: p.nameFa, nameEn: p.nameEn, descriptionFa: p.descriptionFa, descriptionEn: p.descriptionEn,
      price: p.price, discountPrice: p.discountPrice, stock: p.stock, isFeatured: p.isFeatured, prepTimeMinutes: p.prepTimeMinutes,
      tags: p.tags, images: p.images.map((i) => ({ url: i.url })), category: p.category, rating, reviewCount: ratings.length,
      hasVariants: p.variants.length > 0, hasRequiredOptions: p.options.some((o) => o.required),
    };
  };

  const allProducts = productRows.map(toCard);
  const featured = productRows.filter((p) => p.isFeatured).slice(0, 4).map(toCard);
  const offerProducts = productRows.filter((p) => p.discountPrice !== null).slice(0, 4).map(toCard);
  const bestSellers = [...productRows].sort((a, b) => b._count.orderItems - a._count.orderItems).slice(0, 4).map(toCard);
  const h = settings.home;
  const featuredFallback = featured.length ? featured : allProducts.slice(0, 4);
  const bestFallback = bestSellers.length ? bestSellers : allProducts.slice(0, 4);
  const testimonials = reviewRows.map((r) => ({ id: r.id, authorName: r.authorName, rating: r.rating, comment: r.comment, productNameFa: r.product.nameFa, productNameEn: r.product.nameEn }));
  const instagramUrl = instagram?.url || "#";
  const mainBanner = banners[0];
  const Arrow = fa ? ArrowLeft : ArrowRight;

  return (
    <>
      <section className="relative min-h-[740px] lg:min-h-[840px] flex items-center overflow-hidden">
        <div className="absolute inset-0">
          <Image src={h.heroImage || "/images/hero-coffee.webp"} alt={fa ? h.heroImageAltFa : h.heroImageAltEn} fill priority sizes="100vw" className={`object-cover object-center ${fa ? "-scale-x-100" : ""}`} />
          <div className="absolute inset-0" style={{ background: fa ? "linear-gradient(to left, rgba(var(--hero-rgb),.97) 0%, rgba(var(--hero-rgb),.88) 28%, rgba(var(--hero-rgb),.5) 56%, rgba(var(--hero-rgb),.28) 100%)" : "linear-gradient(to right, rgba(var(--hero-rgb),.97) 0%, rgba(var(--hero-rgb),.88) 28%, rgba(var(--hero-rgb),.5) 56%, rgba(var(--hero-rgb),.28) 100%)" }} />
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-ink to-transparent" />
        </div>
        <div className="container-x relative pt-32 pb-28 lg:pt-36 lg:pb-32">
          <div className="max-w-[680px]">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-amber/25 bg-espresso/45 backdrop-blur px-4 py-2 text-[12px] font-semibold text-amber">
                <span className="w-1.5 h-1.5 rounded-full bg-amber shadow-[0_0_10px_2px_rgba(233,161,90,.6)]" />
                {fa ? h.heroEyebrowFa : h.heroEyebrowEn}
              </span>
            </Reveal>
            <Reveal delay={0.08}>
              <h1 className={`display mt-6 text-cream text-balance ${fa ? "text-[40px] sm:text-5xl lg:text-[68px] xl:text-[76px]" : "text-5xl sm:text-6xl lg:text-[76px] xl:text-[86px]"}`}>
                {fa ? h.heroTitleFa : h.heroTitleEn} <span className="gold-text">{fa ? h.heroTitleAccentFa : h.heroTitleAccentEn}</span>
              </h1>
            </Reveal>
            <Reveal delay={0.16}>
              <p className="mt-6 text-[15px] md:text-base leading-9 text-cream/75 max-w-xl">{fa ? h.heroSubtitleFa : h.heroSubtitleEn}</p>
            </Reveal>
            <Reveal delay={0.24}>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/menu" className="btn-primary px-7 py-4 text-[15px]"><ShoppingBag className="w-5 h-5" />{t.home.orderNow}</Link>
                <Link href="/reservations" className="btn-outline px-7 py-4 text-[15px]"><CalendarCheck className="w-5 h-5 text-amber" />{t.home.reserveTable}</Link>
              </div>
            </Reveal>
            <Reveal delay={0.32}>
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl">
                {settings.highlights.slice(0, 3).map((item) => (
                  <div key={item.titleEn} className="glass-soft rounded-2xl p-3.5 flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-amber/12 border border-amber/25 text-amber grid place-items-center shrink-0"><ChoiceIcon name={item.icon} className="w-[18px] h-[18px]" /></span>
                    <div className="min-w-0"><p className="text-[12.5px] font-bold truncate">{fa ? item.titleFa : item.titleEn}</p><p className="text-[10.5px] text-muted line-clamp-1 mt-0.5">{fa ? item.textFa : item.textEn}</p></div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="relative z-10 -mt-14 lg:-mt-20 pb-10" id="menu">
        <div className="container-x">
          <Reveal>
            <div className="glass rounded-[32px] p-5 md:p-7 xl:p-8 shadow-[0_40px_90px_-40px_rgba(0,0,0,.9)]">
              <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px] gap-6 xl:gap-7">
                <div className="min-w-0">
                  <MenuIntroHeader title={fa ? h.menuTitleFa : h.menuTitleEn} subtitle={fa ? h.menuSubtitleFa : h.menuSubtitleEn} locale={locale} />
                  <div className="mt-5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" aria-label={t.menu.categories}>
                    <Link href="/menu" className="shrink-0 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber to-caramel text-espresso px-4 py-2 text-[12.5px] font-extrabold shadow-lg shadow-amber/20">{fa ? "همه محصولات" : "All products"}</Link>
                    {categoryRows.map((c) => (
                      <Link key={c.id} href={`/menu?category=${c.slug}`} className="shrink-0 inline-flex items-center gap-2 rounded-full border border-line bg-black/15 px-4 py-2 text-[12.5px] font-semibold text-cream/80 hover:border-amber/50 hover:text-amber transition">
                        <ChoiceIcon name={c.icon} className="w-4 h-4 text-amber/85" />{fa ? c.nameFa : c.nameEn}
                      </Link>
                    ))}
                  </div>
                  {featuredFallback.length === 0 ? (
                    <div className="mt-6 rounded-2xl border border-line p-8 text-center text-muted text-sm">محصولی برای نمایش وجود ندارد.</div>
                  ) : (
                    <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {featuredFallback.map((p, i) => <Reveal key={p.id} delay={i * 0.05}><ProductCard product={p} isFavorite={favorites.has(p.id)} className="h-full" /></Reveal>)}
                    </div>
                  )}
                </div>
                <aside className="xl:pt-[70px]"><QuickReservation /></aside>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section-pad pt-12">
        <div className="container-x">
          <Reveal>
            <SectionHeading
              eyebrow={fa ? "محبوب‌ترین‌ها" : "Guest favourites"}
              title={fa ? h.bestTitleFa : h.bestTitleEn}
              subtitle={fa ? h.bestSubtitleFa : h.bestSubtitleEn}
              action={<Link href="/menu?sort=popular" className="btn-ghost text-amber shrink-0 self-start md:self-auto">{t.common.viewAll}<Arrow className="w-4 h-4" /></Link>}
            />
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
            {bestFallback.map((p, i) => <Reveal key={p.id} delay={i * 0.06}><ProductCard product={p} isFavorite={favorites.has(p.id)} className="h-full" /></Reveal>)}
          </div>
        </div>
      </section>

      {(mainBanner || offerProducts.length > 0) && (
        <section className="pb-8 lg:pb-14">
          <div className="container-x">
            <Reveal><SectionHeading align="start" eyebrow={t.home.offersEyebrow} title={fa ? h.offersTitleFa : h.offersTitleEn} subtitle={fa ? h.offersSubtitleFa : h.offersSubtitleEn} /></Reveal>
            {mainBanner && (
              <Reveal>
                <div className="relative overflow-hidden rounded-[32px] border border-amber/20 min-h-[340px] md:min-h-[380px] flex items-end group">
                  <Image src={mainBanner.imageUrl} alt={fa ? mainBanner.titleFa : mainBanner.titleEn} fill sizes="100vw" className="object-cover transition-transform duration-[1.4s] group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-r from-espresso via-espresso/80 to-espresso/15 rtl:bg-gradient-to-l" />
                  <div className="absolute inset-0 bg-gradient-to-t from-espresso/80 via-transparent to-transparent" />
                  <div className="relative p-7 md:p-11 max-w-2xl">
                    <span className="inline-flex items-center gap-2 rounded-full bg-amber text-espresso px-3.5 py-1.5 text-[11px] font-black">{t.home.specialOffer}</span>
                    <h3 className={`display mt-4 text-cream text-balance ${fa ? "text-3xl md:text-[40px] leading-[1.5]" : "text-4xl md:text-5xl leading-[1.1]"}`}>{fa ? mainBanner.titleFa : mainBanner.titleEn}</h3>
                    {(mainBanner.subtitleFa || mainBanner.subtitleEn) && <p className="mt-3 text-[14px] text-cream/75 leading-8 max-w-lg">{fa ? mainBanner.subtitleFa : mainBanner.subtitleEn}</p>}
                    <Link href={mainBanner.link || "/menu"} className="btn-primary mt-6">{fa ? mainBanner.ctaFa || t.home.orderNow : mainBanner.ctaEn || t.home.orderNow}<Arrow className="w-4 h-4" /></Link>
                  </div>
                </div>
              </Reveal>
            )}
            {offerProducts.length > 0 && (
              <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
                {offerProducts.map((p, i) => <Reveal key={p.id} delay={i * 0.06}><ProductCard product={p} isFavorite={favorites.has(p.id)} className="h-full" /></Reveal>)}
              </div>
            )}
          </div>
        </section>
      )}

      <AboutSection settings={settings} t={t} locale={locale} />
      <WhySection settings={settings} t={t} locale={locale} />
      <TestimonialsSection reviews={testimonials} locale={locale} t={t} settings={settings} />
      <GallerySection gallery={gallery} locale={locale} t={t} settings={settings} instagramUrl={instagramUrl} />
      <HomeBottomStrip settings={settings} t={t} locale={locale} />
    </>
  );
}

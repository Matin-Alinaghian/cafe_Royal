import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, MessageSquare, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getLocale, getDictionary } from "@/lib/i18n";
import { getCustomerSession } from "@/lib/auth";
import { parseChoices } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { toProductCard, productCardInclude } from "@/lib/product-view";
import { ProductCard } from "@/components/product-card";
import { ProductPurchase, ReviewForm, type PurchaseProduct } from "@/components/product/product-purchase";
import { Stars, SectionHeading } from "@/components/ui-server";
import { Reveal } from "@/components/ui";
import { breadcrumbLd, graphLd, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

async function getProduct(slug: string) {
  return prisma.product.findFirst({
    where: { slug, isPublished: true },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      category: true,
      variants: { orderBy: { sortOrder: "asc" } },
      options: { orderBy: { sortOrder: "asc" } },
      reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 30 },
    },
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const [product, locale] = await Promise.all([getProduct(slug), getLocale()]);
  if (!product) return { title: "Not found" };
  const fa = locale === "fa";
  const title = fa ? product.nameFa : product.nameEn;
  const rawDescription = fa ? product.descriptionFa : product.descriptionEn;
  const description = rawDescription.slice(0, 160) || title;
  return pageMetadata({
    locale,
    title,
    description,
    path: `/menu/${product.slug}`,
    image: product.images[0]?.url,
    keywords: Array.from(new Set([title, product.sku, ...product.tags].filter(Boolean))),
  });
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [product, locale, session] = await Promise.all([getProduct(slug), getLocale(), getCustomerSession()]);
  if (!product) notFound();
  const t = getDictionary(locale);
  const fa = locale === "fa";

  const [relatedRows, fav] = await Promise.all([
    prisma.product.findMany({ where: { categoryId: product.categoryId, id: { not: product.id }, isPublished: true }, include: productCardInclude, take: 4, orderBy: { isFeatured: "desc" } }),
    session ? prisma.favorite.findUnique({ where: { userId_productId: { userId: session.id, productId: product.id } }, select: { id: true } }) : Promise.resolve(null),
  ]);
  const related = relatedRows.map(toProductCard);
  const ratings = product.reviews.map((r) => r.rating);
  const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;

  const purchase: PurchaseProduct = {
    id: product.id, slug: product.slug, nameFa: product.nameFa, nameEn: product.nameEn, descriptionFa: product.descriptionFa, descriptionEn: product.descriptionEn,
    price: product.price, discountPrice: product.discountPrice, stock: product.stock, prepTimeMinutes: product.prepTimeMinutes, sku: product.sku, tags: product.tags,
    images: product.images.map((i) => ({ url: i.url, altFa: i.altFa, altEn: i.altEn })),
    category: { slug: product.category.slug, nameFa: product.category.nameFa, nameEn: product.category.nameEn },
    variants: product.variants.map((v) => ({ id: v.id, labelFa: v.labelFa, labelEn: v.labelEn, priceDelta: v.priceDelta, isDefault: v.isDefault })),
    options: product.options.map((o) => ({ id: o.id, nameFa: o.nameFa, nameEn: o.nameEn, type: o.type, required: o.required, maxSelect: o.maxSelect, choices: parseChoices(o.choices) })),
  };

  const baseUrl = process.env.APP_URL || "http://127.0.0.1:3000";
  const productUrl = `${baseUrl}/menu/${product.slug}`;
  const productName = fa ? product.nameFa : product.nameEn;
  const categoryName = fa ? product.category.nameFa : product.category.nameEn;
  const productLd = {
    "@type": "Product",
    "@id": `${productUrl}#product`,
    name: productName,
    description: fa ? product.descriptionFa : product.descriptionEn,
    image: product.images.map((i) => `${baseUrl}${i.url.startsWith("/") ? i.url : `/${i.url}`}`),
    sku: product.sku,
    url: productUrl,
    brand: { "@type": "Brand", name: "Royal Coffee" },
    category: categoryName,
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "IRR",
      price: (product.discountPrice ?? product.price) * 10,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: fa ? "کافه رویال" : "Royal Coffee", url: baseUrl },
    },
    ...(ratings.length
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: ratings.length, bestRating: 5, worstRating: 1 } }
      : {}),
    ...(product.reviews.length
      ? {
          review: product.reviews.slice(0, 10).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.authorName },
            datePublished: r.createdAt.toISOString().slice(0, 10),
            reviewBody: r.comment,
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
          })),
        }
      : {}),
  };
  const jsonLd = graphLd([
    breadcrumbLd([
      { name: fa ? "خانه" : "Home", path: "/" },
      { name: fa ? "منو" : "Menu", path: "/menu" },
      { name: categoryName, path: `/menu?category=${encodeURIComponent(product.category.slug)}` },
      { name: productName, path: `/menu/${product.slug}` },
    ]),
    productLd,
  ]);

  return (
    <div className="pt-[104px] pb-16">
      <JsonLd data={jsonLd} />
      <div className="container-x">
        <nav className="flex flex-wrap items-center gap-2 text-xs text-muted mb-6" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-amber transition">{t.nav.home}</Link>
          <span className="text-amber/50">/</span>
          <Link href="/menu" className="hover:text-amber transition">{t.nav.menu}</Link>
          <span className="text-amber/50">/</span>
          <Link href={`/menu?category=${product.category.slug}`} className="hover:text-amber transition">{fa ? product.category.nameFa : product.category.nameEn}</Link>
          <span className="text-amber/50">/</span>
          <span className="text-cream/90">{fa ? product.nameFa : product.nameEn}</span>
        </nav>

        <ProductPurchase product={purchase} isFavorite={Boolean(fav)} />

        <div className="hairline my-12" />

        <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-8 items-start">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-5">
              <MessageSquare className="w-5 h-5 text-amber" />
              <h2 className="text-2xl font-extrabold">{t.product.reviews}</h2>
              {ratings.length > 0 && (
                <span className="inline-flex items-center gap-2 text-sm text-muted">
                  <Stars rating={avg} /> {avg.toLocaleString(fa ? "fa-IR" : "en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ({ratings.length.toLocaleString(fa ? "fa-IR" : "en-US")})
                </span>
              )}
            </div>
            {product.reviews.length === 0 ? (
              <div className="rounded-[24px] border border-line bg-white/[0.025] p-8 text-sm text-muted leading-8">{t.product.noReviews}</div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {product.reviews.map((r) => (
                  <article key={r.id} className="rounded-[24px] border border-line bg-white/[0.03] p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-full bg-coffee text-cream font-bold grid place-items-center">{r.authorName.charAt(0)}</span>
                        <div>
                          <p className="text-[13px] font-bold">{r.authorName}</p>
                          <p className="text-[10.5px] text-muted">{formatDate(r.createdAt, locale)}</p>
                        </div>
                      </div>
                      <Stars rating={r.rating} />
                    </div>
                    <p className="mt-3 text-[13px] leading-7 text-cream/80">{r.comment}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
          <div className="lg:sticky lg:top-[100px]">
            {session ? (
              <ReviewForm productId={product.id} />
            ) : (
              <div className="rounded-[26px] border border-line bg-white/[0.03] p-6 text-sm leading-7">
                <p className="text-muted mb-4">{t.product.loginToReview}</p>
                <Link href={`/login?next=/menu/${product.slug}`} className="btn-primary w-full">{t.nav.login}<Star className="w-4 h-4" /></Link>
              </div>
            )}
          </div>
        </section>

        {related.length > 0 && (
          <section className="mt-16">
            <SectionHeading align="start" eyebrow={fa ? "پیشنهاد باریستا" : "Barista picks"} title={t.product.related} />
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
              {related.map((p, i) => (
                <Reveal key={p.id} delay={i * 0.05}><ProductCard product={p} className="h-full" priority={i < 3} /></Reveal>
              ))}
            </div>
          </section>
        )}

        <div className="mt-12">
          <Link href="/menu" className="btn-outline">
            {fa ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            {t.common.back} — {t.nav.menu}
          </Link>
        </div>
      </div>
    </div>
  );
}

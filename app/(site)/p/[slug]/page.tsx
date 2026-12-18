import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getDictionary, getLocale } from "@/lib/i18n";
import { absoluteUrl, breadcrumbLd, graphLd, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const dynamic = "force-dynamic";
type Params = Promise<{ slug: string }>;

async function getPage(slug: string) {
  return prisma.cmsPage.findFirst({ where: { slug, isPublished: true } });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const [page, locale] = await Promise.all([getPage(slug), getLocale()]);
  if (!page) return { title: "Not found", robots: { index: false, follow: false } };
  const fa = locale === "fa";
  const rawTitle = (fa ? page.metaTitleFa : page.metaTitleEn) || (fa ? page.titleFa : page.titleEn);
  // CMS editors often include the brand in the SEO title; strip it because the root template adds it once.
  const title = rawTitle.replace(/\s*[|｜–—-]\s*(کافه رویال|Royal Coffee)\s*$/u, "").trim() || rawTitle;
  const description = ((fa ? page.metaDescriptionFa : page.metaDescriptionEn) || (fa ? page.contentFa : page.contentEn)).replace(/\s+/g, " ").trim().slice(0, 160) || title;
  return pageMetadata({ locale, title, description, path: `/p/${page.slug}`, type: "article" });
}

export default async function CmsPageView({ params }: { params: Params }) {
  const { slug } = await params;
  const locale = await getLocale();
  const [page, t] = await Promise.all([getPage(slug), getDictionary(locale)]);
  if (!page) notFound();
  const fa = locale === "fa";
  const paragraphs = (fa ? page.contentFa : page.contentEn).split(/\n\n+/).filter(Boolean);
  const title = fa ? page.titleFa : page.titleEn;
  const jsonLd = graphLd([
    breadcrumbLd([
      { name: fa ? "خانه" : "Home", path: "/" },
      { name: title, path: `/p/${page.slug}` },
    ]),
    {
      "@type": "WebPage",
      name: title,
      url: absoluteUrl(`/p/${page.slug}`),
      dateModified: page.updatedAt.toISOString(),
      inLanguage: fa ? "fa-IR" : "en",
      isPartOf: { "@id": `${absoluteUrl("/")}#website` },
    },
  ]);
  return (
    <div className="pt-[116px] pb-20">
      <JsonLd data={jsonLd} />
      <article className="container-x max-w-3xl">
        <nav className="text-xs text-muted mb-5"><Link href="/" className="hover:text-amber transition">{t.nav.home}</Link> <span className="text-amber/50 mx-1.5">/</span> <span className="text-cream/85">{fa ? page.titleFa : page.titleEn}</span></nav>
        <span className="eyebrow mb-3"><span className="w-6 h-px bg-amber/60" />{fa ? "کافه رویال" : "Royal Coffee"}</span>
        <h1 className="display text-3xl md:text-[44px] leading-[1.45] mb-8">{fa ? page.titleFa : page.titleEn}</h1>
        <div className="rounded-[28px] border border-line bg-white/[0.03] p-6 md:p-9 space-y-5 text-[14px] leading-9 text-cream/80">
          {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <p className="text-[11.5px] text-muted mt-5">{fa ? "آخرین به‌روزرسانی" : "Last updated"}: {new Intl.DateTimeFormat(fa ? "fa-IR-u-ca-persian" : "en-US", { year: "numeric", month: "long", day: "numeric" }).format(page.updatedAt)}</p>
      </article>
    </div>
  );
}

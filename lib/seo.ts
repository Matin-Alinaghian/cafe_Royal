import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n";

/** Public site origin, from APP_URL, without a trailing slash. */
export function siteUrl(): string {
  return (process.env.APP_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
}

/** Turn a root-relative path or an already absolute URL into an absolute URL. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
  return `${siteUrl()}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

/** JSON-LD graph wrapper so any page can emit several linked schema.org nodes at once. */
export function graphLd(nodes: object[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}

/** schema.org BreadcrumbList from an ordered list of { name, path }. */
export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export type PageMetaInput = {
  locale: Locale;
  /** Page title without the brand suffix; the root layout template adds the brand. */
  title: string;
  description: string;
  /** Canonical path, e.g. "/menu" or "/menu?category=coffee". */
  path: string;
  /** Absolute URL or root-relative image path. */
  image?: string | null;
  type?: "website" | "article";
  robots?: Metadata["robots"];
  keywords?: string[];
};

/** Complete per-page metadata: canonical, OpenGraph and Twitter cards consistent for FA and EN. */
export function pageMetadata({ locale, title, description, path, image, type = "website", robots, keywords }: PageMetaInput): Metadata {
  const fa = locale === "fa";
  const url = absoluteUrl(path);
  const imageUrl = absoluteUrl(image || "/images/hero-coffee.webp");
  const brand = fa ? "کافه رویال" : "Royal Coffee";
  const fullTitle = `${title} | ${brand}`;
  return {
    title,
    description,
    ...(keywords && keywords.length ? { keywords } : {}),
    ...(robots ? { robots } : {}),
    alternates: { canonical: url },
    openGraph: {
      type,
      locale: fa ? "fa_IR" : "en_US",
      url,
      siteName: brand,
      title: fullTitle,
      description,
      images: [{ url: imageUrl, width: 1392, height: 752, alt: title }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [imageUrl] },
  };
}

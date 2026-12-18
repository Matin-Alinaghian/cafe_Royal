import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { absoluteUrl, siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

function latest(...dates: (Date | null | undefined)[]): Date | undefined {
  const valid = dates.filter((d): d is Date => d instanceof Date && !Number.isNaN(d.getTime()));
  return valid.length ? new Date(Math.max(...valid.map((d) => d.getTime()))) : undefined;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const fallback: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/menu`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/reservations`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/qr`, changeFrequency: "monthly", priority: 0.4 },
  ];
  try {
    const [products, categories, pages, settingMax, reviewMax] = await Promise.all([
      prisma.product.findMany({
        where: { isPublished: true },
        orderBy: { updatedAt: "desc" },
        select: { slug: true, updatedAt: true, images: { orderBy: { sortOrder: "asc" }, take: 4, select: { url: true } } },
      }),
      prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, updatedAt: true } }),
      prisma.cmsPage.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
      prisma.siteSetting.aggregate({ _max: { updatedAt: true } }),
      prisma.review.aggregate({ where: { status: "APPROVED" }, _max: { createdAt: true } }),
    ]);
    const newestProduct = products[0]?.updatedAt;
    const settingsUpdated = settingMax._max.updatedAt ?? undefined;
    const homeUpdated = latest(newestProduct, settingsUpdated, reviewMax._max.createdAt);
    const menuUpdated = latest(newestProduct, settingsUpdated);
    return [
      { url: `${base}/`, lastModified: homeUpdated, changeFrequency: "daily", priority: 1 },
      { url: `${base}/menu`, lastModified: menuUpdated, changeFrequency: "daily", priority: 0.9 },
      { url: `${base}/reservations`, lastModified: settingsUpdated, changeFrequency: "weekly", priority: 0.8 },
      { url: `${base}/about`, lastModified: settingsUpdated, changeFrequency: "monthly", priority: 0.6 },
      { url: `${base}/contact`, lastModified: settingsUpdated, changeFrequency: "monthly", priority: 0.6 },
      { url: `${base}/qr`, lastModified: newestProduct, changeFrequency: "monthly", priority: 0.4 },
      ...categories.map((c) => ({
        url: `${base}/menu?category=${encodeURIComponent(c.slug)}`,
        lastModified: latest(c.updatedAt, newestProduct),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...products.map((p) => ({
        url: `${base}/menu/${encodeURIComponent(p.slug)}`,
        lastModified: p.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
        images: p.images.map((i) => absoluteUrl(i.url)),
      })),
      ...pages.map((p) => ({
        url: `${base}/p/${encodeURIComponent(p.slug)}`,
        lastModified: p.updatedAt,
        changeFrequency: "yearly" as const,
        priority: 0.3,
      })),
    ];
  } catch {
    return fallback;
  }
}

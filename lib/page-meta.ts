import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n";

/**
 * Localized title for transactional storefront pages (login, cart, checkout...).
 * These pages are kept out of search indexes by default; pass `extra.robots` to change that.
 */
export async function localizedMetadata(fa: string, en: string, extra: Omit<Metadata, "title"> = {}): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "fa" ? fa : en,
    robots: { index: false, follow: true },
    ...extra,
  };
}

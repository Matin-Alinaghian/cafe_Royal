import type { GalleryItem } from "./cms";

/**
 * Optional live Instagram gallery. When INSTAGRAM_ACCESS_TOKEN and INSTAGRAM_USER_ID are configured,
 * the latest media is fetched from the Instagram Graph API. On any failure we fall back to the
 * CMS-managed gallery so the homepage never breaks.
 */
export async function getGallery(fallback: GalleryItem[]): Promise<GalleryItem[]> {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN?.trim() || "";
  const userId = process.env.INSTAGRAM_USER_ID?.trim() || "";
  if (!token || !userId) return fallback;
  try {
    const url = new URL(`https://graph.facebook.com/v21.0/${encodeURIComponent(userId)}/media`);
    url.searchParams.set("fields", "id,caption,media_type,media_url,thumbnail_url,permalink");
    url.searchParams.set("limit", "6");
    url.searchParams.set("access_token", token);
    const res = await fetch(url, { next: { revalidate: 1800 } });
    if (!res.ok) return fallback;
    const json = (await res.json()) as { data?: { id: string; caption?: string; media_type?: string; media_url?: string; thumbnail_url?: string; permalink?: string }[] };
    const items = (json.data ?? [])
      .map((m) => ({
        image: m.media_type === "VIDEO" ? m.thumbnail_url || m.media_url || "" : m.media_url || "",
        captionFa: (m.caption ?? "لحظه‌ای در کافه رویال").slice(0, 80),
        captionEn: (m.caption ?? "A moment at Royal Coffee").slice(0, 80),
        link: m.permalink ?? "",
      }))
      .filter((m) => m.image);
    return items.length ? items : fallback;
  } catch (error) {
    console.error("[instagram] falling back to CMS gallery", error);
    return fallback;
  }
}

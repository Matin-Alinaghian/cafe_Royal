import type { Metadata } from "next";
import { ReservationClient } from "@/components/reservations/reservation-client";
import { getReservationSettings } from "@/lib/reservations";
import { getDictionary, getLocale } from "@/lib/i18n";
import { absoluteUrl, breadcrumbLd, graphLd, pageMetadata, siteUrl } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const fa = locale === "fa";
  return pageMetadata({
    locale,
    title: fa ? "رزرو میز" : "Table reservation",
    description: fa
      ? "رزرو آنلاین میز در کافه رویال؛ تاریخ، ساعت و تعداد نفرات را انتخاب کنید و میز خود را همین حالا رزرو کنید."
      : "Reserve a table online at Royal Coffee — pick a date, time and party size in a few seconds.",
    path: "/reservations",
    image: "/images/interior.webp",
  });
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ReservationsPage({ searchParams }: { searchParams: SearchParams }) {
  const [locale, sp, settings] = await Promise.all([getLocale(), searchParams, getReservationSettings()]);
  const t = getDictionary(locale);
  const fa = locale === "fa";
  const rawDate = Array.isArray(sp.date) ? sp.date[0] : sp.date;
  const rawSize = Array.isArray(sp.partySize) ? sp.partySize[0] : sp.partySize;
  const initialDate = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : "";
  const initialPartySize = Number(rawSize) > 0 ? Math.min(Number(rawSize), settings.maxGuestsPerReservation) : 2;
  const jsonLd = graphLd([
    breadcrumbLd([
      { name: fa ? "خانه" : "Home", path: "/" },
      { name: fa ? "رزرو میز" : "Table reservation", path: "/reservations" },
    ]),
    {
      "@type": "WebPage",
      name: fa ? "رزرو میز کافه رویال" : "Reserve a table at Royal Coffee",
      url: absoluteUrl("/reservations"),
      inLanguage: fa ? "fa-IR" : "en",
      isPartOf: { "@id": `${siteUrl()}/#website` },
      about: { "@id": `${siteUrl()}/#cafe` },
    },
  ]);

  return (
    <div className="pt-[104px] pb-16">
      <JsonLd data={jsonLd} />
      <div className="container-x">
        <div className="relative overflow-hidden rounded-[32px] border border-line bg-gradient-to-br from-tone1 via-tone2 to-tone3 p-7 md:p-10 mb-6">
          <div className="absolute -top-24 -end-10 w-72 h-72 rounded-full bg-amber/10 blur-3xl pointer-events-none" />
          <div className="relative max-w-2xl">
            <span className="eyebrow mb-3"><span className="w-6 h-px bg-amber/60" />{fa ? "رزرو آنلاین" : "Online reservation"}</span>
            <h1 className="display text-3xl md:text-[42px] text-balance">{t.reservations.title}</h1>
            <p className="mt-4 text-muted text-[15px] leading-8">{t.reservations.subtitle}</p>
            <p className="mt-2 text-xs text-muted/80">{t.reservations.intro}</p>
          </div>
        </div>
        <ReservationClient initialDate={initialDate} initialPartySize={initialPartySize} />
      </div>
    </div>
  );
}

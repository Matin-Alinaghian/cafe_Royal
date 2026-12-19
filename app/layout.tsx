import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import Script from "next/script";
import "./globals.css";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/cms";
import { getLocale } from "@/lib/i18n";
import { absoluteUrl, graphLd, siteUrl } from "@/lib/seo";
import { toEnglishDigits } from "@/lib/utils";
import { JsonLd } from "@/components/seo/json-ld";

export const viewport: Viewport = {
  themeColor: "#160D08",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const [settings, locale] = await Promise.all([getSiteSettings(), getLocale()]);
  const fa = locale === "fa";
  const baseUrl = siteUrl();
  const title = fa ? settings.seo.titleFa : settings.seo.titleEn;
  const description = fa ? settings.seo.descriptionFa : settings.seo.descriptionEn;
  const image = absoluteUrl(settings.seo.ogImage || "/images/hero-coffee.webp");
  const brand = fa ? "کافه رویال" : "Royal Coffee";
  return {
    metadataBase: new URL(baseUrl),
    applicationName: brand,
    title: { default: title, template: `%s | ${brand}` },
    description,
    keywords: settings.seo.keywords.split(",").map((k) => k.trim()).filter(Boolean),
    openGraph: {
      type: "website",
      locale: fa ? "fa_IR" : "en_US",
      url: baseUrl,
      siteName: brand,
      title,
      description,
      images: [{ url: image, width: 1392, height: 752, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    icons: { icon: "/favicon.svg" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [settings, locale, socialRows] = await Promise.all([
    getSiteSettings(),
    getLocale(),
    prisma.socialLink.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: { url: true } }).catch(() => []),
  ]);
  const fa = locale === "fa";
  const theme = settings.theme;
  const style = {
    "--espresso": theme.espresso,
    "--dark-brown": theme.darkBrown,
    "--coffee": theme.coffee,
    "--caramel": theme.caramel,
    "--amber": theme.amber,
    "--cream": theme.cream,
  } as CSSProperties;
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const baseUrl = siteUrl();
  const brand = fa ? "کافه رویال" : "Royal Coffee";
  const description = fa ? settings.seo.descriptionFa : settings.seo.descriptionEn;
  const cafeId = `${baseUrl}/#cafe`;
  const websiteId = `${baseUrl}/#website`;
  const images = Array.from(new Set([absoluteUrl(settings.seo.ogImage || "/images/hero-coffee.webp"), absoluteUrl("/images/interior.webp")]));
  const sameAs = Array.from(new Set([...socialRows.map((s) => s.url).filter((u) => u.startsWith("http")), settings.contact.whatsapp ? `https://wa.me/${settings.contact.whatsapp.replace(/[^\d]/g, "")}` : ""].filter(Boolean)));

  const localBusiness = {
    "@type": "CafeOrCoffeeShop",
    "@id": cafeId,
    name: brand,
    alternateName: "Royal Coffee",
    description,
    url: baseUrl,
    image: images,
    telephone: toEnglishDigits(settings.contact.phone.split(/[\/\n,]+/)[0].trim()),
    email: settings.contact.email,
    servesCuisine: ["Coffee", "Desserts", "Breakfast", "Sandwiches"],
    priceRange: "$$",
    currenciesAccepted: "IRR",
    paymentAccepted: "Cash, Credit Card",
    address: {
      "@type": "PostalAddress",
      streetAddress: fa ? settings.contact.addressFa : settings.contact.addressEn,
      addressLocality: fa ? "تهران" : "Tehran",
      addressRegion: fa ? "تهران" : "Tehran",
      addressCountry: "IR",
    },
    areaServed: { "@type": "City", name: fa ? "تهران" : "Tehran" },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "08:00",
        closes: "23:00",
      },
    ],
    sameAs,
    hasMenu: `${baseUrl}/menu`,
    acceptsReservations: "True",
  };

  const website = {
    "@type": "WebSite",
    "@id": websiteId,
    url: baseUrl,
    name: brand,
    alternateName: "Royal Coffee",
    description,
    inLanguage: ["fa-IR", "en"],
    publisher: { "@id": cafeId },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${baseUrl}/menu?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang={fa ? "fa" : "en"} dir={fa ? "rtl" : "ltr"} style={style} suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/Vazirmatn.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/CormorantGaramond.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(location.pathname.indexOf('/admin')!==0&&localStorage.getItem('rc_theme_v1')==='violet')document.documentElement.setAttribute('data-theme','violet')}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen bg-ink text-cream antialiased">
        {children}
        <JsonLd data={graphLd([localBusiness, website])} />
        {gaId ? (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}</Script>
          </>
        ) : null}
      </body>
    </html>
  );
}

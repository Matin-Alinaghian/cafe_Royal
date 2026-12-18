import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarCheck, Quote } from "lucide-react";
import { getSiteSettings } from "@/lib/cms";
import { getDictionary, getLocale } from "@/lib/i18n";
import { Reveal } from "@/components/ui";
import { ChoiceIcon, SectionHeading } from "@/components/ui-server";
import { breadcrumbLd, graphLd, pageMetadata, siteUrl } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const [locale, settings] = await Promise.all([getLocale(), getSiteSettings()]);
  const fa = locale === "fa";
  const story = (fa ? settings.about.storyFa : settings.about.storyEn).replace(/\s+/g, " ").trim();
  const description = story.length >= 60 ? `${story.slice(0, 157).trim()}…` : (fa ? settings.about.subtitleFa : settings.about.subtitleEn);
  return pageMetadata({
    locale,
    title: fa ? "درباره ما" : "About us",
    description,
    path: "/about",
    image: settings.about.image || "/images/interior.webp",
  });
}

export default async function AboutPage() {
  const [locale, settings] = await Promise.all([getLocale(), getSiteSettings()]);
  const t = getDictionary(locale);
  const fa = locale === "fa";
  const a = settings.about;
  const paragraphs = (fa ? a.storyFa : a.storyEn).split(/\n\n+/).filter(Boolean);
  const paragraphs2 = (fa ? a.story2Fa : a.story2En).split(/\n\n+/).filter(Boolean);
  const Arrow = fa ? ArrowLeft : ArrowRight;
  const jsonLd = graphLd([
    breadcrumbLd([
      { name: fa ? "خانه" : "Home", path: "/" },
      { name: fa ? "درباره ما" : "About us", path: "/about" },
    ]),
    {
      "@type": "AboutPage",
      name: fa ? "درباره کافه رویال" : "About Royal Coffee",
      description: fa ? a.subtitleFa : a.subtitleEn,
      url: `${siteUrl()}/about`,
      inLanguage: fa ? "fa-IR" : "en",
      mainEntity: { "@id": `${siteUrl()}/#cafe` },
    },
  ]);

  return (
    <div className="pt-[104px] pb-16">
      <JsonLd data={jsonLd} />
      <div className="container-x">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="eyebrow mb-3"><span className="w-6 h-px bg-amber/60" />{t.about.story}</span>
            <h1 className="display text-3xl md:text-[48px] leading-[1.45] text-balance">{fa ? a.titleFa : a.titleEn}</h1>
            <p className="text-amber font-semibold text-[15px] mt-4">{fa ? a.subtitleFa : a.subtitleEn}</p>
            <div className="mt-6 space-y-4 text-[14.5px] leading-9 text-cream/75">
              {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/reservations" className="btn-primary"><CalendarCheck className="w-4 h-4" />{t.about.cta}</Link>
              <Link href="/menu" className="btn-outline">{t.nav.menu}<Arrow className="w-4 h-4" /></Link>
            </div>
          </div>
          <Reveal className="relative">
            <div className="relative aspect-[4/5] rounded-[32px] overflow-hidden border border-line">
              <Image src={a.image || "/images/interior.webp"} alt={fa ? "فضای کافه رویال" : "Royal Coffee interior"} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-transparent to-transparent" />
              <div className="absolute inset-x-5 bottom-5 glass rounded-2xl p-5">
                <Quote className="w-6 h-6 text-amber mb-2" />
                <p className="text-[13px] leading-8 text-cream/85">{fa ? "ما فقط قهوه سرو نمی‌کنیم؛ لحظه‌ای برای نفس کشیدن و لذت بردن می‌سازیم." : "We don't just serve coffee; we create a moment to breathe and enjoy."}</p>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="hairline my-14" />

        <div className="grid lg:grid-cols-2 gap-10 items-start">
          <div>
            <h2 className="display text-2xl md:text-3xl mb-5">{fa ? "مسیر ما تا امروز" : "Our journey so far"}</h2>
            <div className="space-y-4 text-[14px] leading-9 text-muted">
              {paragraphs2.map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <div className="mt-7 grid grid-cols-3 gap-3">
              {[{ v: "۱۳۹۲", fa: "سال تاسیس", en: "Founded" }, { v: "۲۵٬۰۰۰+", fa: "مهمان خوشحال", en: "Happy guests" }, { v: "۴٫۹", fa: "امتیاز مهمانان", en: "Guest rating" }].map((s) => (
                <div key={s.en} className="rounded-2xl border border-line bg-white/[0.03] p-4 text-center"><p className="text-xl font-black text-amber">{s.v}</p><p className="text-[11px] text-muted mt-1">{fa ? s.fa : s.en}</p></div>
              ))}
            </div>
          </div>
          <div>
            <SectionHeading align="start" eyebrow={t.home.whyEyebrow} title={t.about.values} />
            <div className="grid sm:grid-cols-2 gap-3">
              {settings.highlights.slice(0, 6).map((item) => (
                <div key={item.titleEn} className="rounded-2xl border border-line bg-white/[0.03] p-4 flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-amber/12 text-amber grid place-items-center shrink-0"><ChoiceIcon name={item.icon} className="w-[18px] h-[18px]" /></span>
                  <div><p className="text-[13px] font-bold">{fa ? item.titleFa : item.titleEn}</p><p className="text-[11.5px] text-muted leading-6 mt-1">{fa ? item.textFa : item.textEn}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

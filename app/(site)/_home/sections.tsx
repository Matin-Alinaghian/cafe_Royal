import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock, Instagram, Mail, MapPin, Phone, Quote } from "lucide-react";
import { Reveal } from "@/components/ui";
import { ChoiceIcon, SectionHeading, Stars } from "@/components/ui-server";
import { NewsletterForm } from "@/components/site/newsletter-form";
import { QuickReservation } from "@/components/home/quick-reservation";
import type { SiteSettings, GalleryItem } from "@/lib/cms";
import type { Dictionary, Locale } from "@/lib/i18n";

export type Testimonial = {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  productNameFa: string;
  productNameEn: string;
};

function Arrow({ locale }: { locale: Locale }) {
  return locale === "fa" ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />;
}

export function AboutSection({ settings, t, locale }: { settings: SiteSettings; t: Dictionary; locale: Locale }) {
  const fa = locale === "fa";
  const h = settings.home;
  return (
    <section className="section-pad relative overflow-hidden">
      <div className="container-x grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <Reveal className="relative">
          <div className="relative aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5] rounded-[32px] overflow-hidden border border-line">
            <Image src={settings.about.image || "/images/interior.webp"} alt={fa ? "فضای کافه رویال" : "Royal Coffee interior"} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/80 via-transparent to-transparent" />
          </div>
          <div className="absolute -bottom-6 start-5 sm:start-8 glass rounded-2xl px-5 py-4 flex items-center gap-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-amber/15 border border-amber/30 grid place-items-center text-amber">
              <ChoiceIcon name="award" className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] text-muted">{fa ? "امتیاز مهمانان رویال" : "Guest rating"}</p>
              <p className="text-2xl font-black text-cream leading-tight">
                ۴٫۹ <span className="text-amber text-sm font-bold">/ ۵</span>
              </p>
            </div>
          </div>
          <div className="absolute top-6 end-6 rounded-full bg-espresso/90 border border-amber/30 px-4 py-2 text-xs font-bold text-amber">
            {fa ? "از ۱۳۹۲ در کنار شما" : "Serving since 2013"}
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <span className="eyebrow mb-4">
            <span className="w-6 h-px bg-amber/60" />
            {fa ? "داستان ما" : "Our story"}
          </span>
          <h2 className="display text-3xl md:text-[44px] leading-[1.45] text-balance">{fa ? h.aboutTitleFa : h.aboutTitleEn}</h2>
          <p className="mt-6 text-muted leading-9 text-[15px]">{fa ? h.aboutTextFa : h.aboutTextEn}</p>
          <ul className="mt-7 grid sm:grid-cols-2 gap-3">
            {settings.highlights.slice(3, 7).map((item) => (
              <li key={item.titleEn} className="flex items-center gap-3 rounded-2xl border border-line bg-white/[0.025] px-4 py-3">
                <span className="w-9 h-9 rounded-xl bg-amber/12 text-amber grid place-items-center shrink-0">
                  <ChoiceIcon name={item.icon} className="w-[18px] h-[18px]" />
                </span>
                <div>
                  <p className="text-[13px] font-bold">{fa ? item.titleFa : item.titleEn}</p>
                  <p className="text-[11px] text-muted line-clamp-1">{fa ? item.textFa : item.textEn}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/about" className="btn-primary">
              {t.home.aboutCta}
              <Arrow locale={locale} />
            </Link>
            <Link href="/reservations" className="btn-outline">
              {t.nav.reserve}
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function WhySection({ settings, t, locale }: { settings: SiteSettings; t: Dictionary; locale: Locale }) {
  const fa = locale === "fa";
  const h = settings.home;
  return (
    <section className="section-pad pattern-glow border-y border-line bg-tone3">
      <div className="container-x">
        <Reveal>
          <SectionHeading eyebrow={t.home.whyEyebrow} title={fa ? h.whyTitleFa : h.whyTitleEn} subtitle={fa ? h.whySubtitleFa : h.whySubtitleEn} />
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {settings.highlights.map((item, index) => (
            <Reveal key={`${item.titleEn}-${index}`} delay={index * 0.06}>
              <div className="group h-full rounded-[26px] border border-line bg-gradient-to-b from-white/[0.045] to-transparent p-6 card-hover">
                <div className="flex items-start justify-between mb-5">
                  <span className="w-13 h-13 w-[52px] h-[52px] rounded-2xl bg-gradient-to-br from-amber/20 to-caramel/5 border border-amber/25 grid place-items-center text-amber group-hover:bg-amber group-hover:text-espresso transition-colors duration-300">
                    <ChoiceIcon name={item.icon} className="w-6 h-6" />
                  </span>
                  <span className="display text-4xl text-white/[0.06] font-black">{(index + 1).toLocaleString(fa ? "fa-IR" : "en-US", { minimumIntegerDigits: 2, useGrouping: false })}</span>
                </div>
                <h3 className="text-[17px] font-extrabold mb-2">{fa ? item.titleFa : item.titleEn}</h3>
                <p className="text-[13px] leading-7 text-muted">{fa ? item.textFa : item.textEn}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TestimonialsSection({ reviews, locale, t, settings }: { reviews: Testimonial[]; locale: Locale; t: Dictionary; settings: SiteSettings }) {
  const fa = locale === "fa";
  const h = settings.home;
  return (
    <section className="section-pad relative overflow-hidden">
      <div className="absolute top-1/3 -start-40 w-[420px] h-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(89,53,31,0.3),transparent)] pointer-events-none" />
      <div className="container-x relative">
        <Reveal>
          <SectionHeading eyebrow={fa ? "نظر مهمانان" : "Guest voices"} title={fa ? h.testimonialsTitleFa : h.testimonialsTitleEn} />
        </Reveal>
        {reviews.length === 0 ? (
          <p className="text-center text-muted">{t.product.noReviews}</p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {reviews.slice(0, 6).map((r, i) => (
              <Reveal key={r.id} delay={(i % 3) * 0.07}>
                <figure className="relative h-full rounded-[26px] border border-line bg-gradient-to-b from-card/85 to-card2/80 p-6 card-hover">
                  <Quote className="absolute top-5 end-5 w-9 h-9 text-amber/15" fill="currentColor" />
                  <Stars rating={r.rating} />
                  <blockquote className="mt-4 text-[13.5px] leading-8 text-cream/85 min-h-[96px]">«{r.comment}»</blockquote>
                  <figcaption className="mt-5 pt-4 border-t border-line flex items-center gap-3">
                    <span className="w-10 h-10 rounded-full bg-gradient-to-br from-caramel/60 to-coffee text-cream font-black grid place-items-center shrink-0">{r.authorName.charAt(0)}</span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold truncate">{r.authorName}</p>
                      <p className="text-[11px] text-amber/85 truncate">{fa ? r.productNameFa : r.productNameEn}</p>
                    </div>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function GallerySection({ gallery, locale, t, settings, instagramUrl }: { gallery: GalleryItem[]; locale: Locale; t: Dictionary; settings: SiteSettings; instagramUrl: string }) {
  const fa = locale === "fa";
  const h = settings.home;
  return (
    <section className="section-pad border-t border-line bg-tone3">
      <div className="container-x">
        <Reveal>
          <SectionHeading
            eyebrow="@royalcoffee"
            title={fa ? h.galleryTitleFa : h.galleryTitleEn}
            subtitle={fa ? h.gallerySubtitleFa : h.gallerySubtitleEn}
            action={
              <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="btn-outline shrink-0">
                <Instagram className="w-4 h-4" />
                {t.contact.follow}
              </a>
            }
          />
        </Reveal>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {gallery.slice(0, 6).map((g, i) => (
            <Reveal key={`${g.image}-${i}`} delay={i * 0.05}>
              <a
                href={g.link || instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`group relative block aspect-square overflow-hidden rounded-[22px] border border-line ${i === 0 ? "md:col-span-2 md:row-span-2 md:aspect-auto md:h-full" : ""}`}
              >
                <Image src={g.image} alt={fa ? g.captionFa : g.captionEn} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-espresso/90 via-espresso/10 to-transparent opacity-70 group-hover:opacity-100 transition-opacity" />
                <div className="absolute inset-x-0 bottom-0 p-4 translate-y-2 group-hover:translate-y-0 transition-transform">
                  <p className="text-[12px] font-bold text-cream line-clamp-1">{fa ? g.captionFa : g.captionEn}</p>
                </div>
                <span className="absolute top-3 end-3 w-8 h-8 rounded-full bg-black/55 border border-white/15 grid place-items-center text-cream opacity-0 group-hover:opacity-100 transition-opacity">
                  <Instagram className="w-4 h-4" />
                </span>
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeBottomStrip({ settings, t, locale }: { settings: SiteSettings; t: Dictionary; locale: Locale }) {
  const fa = locale === "fa";
  const h = settings.home;
  const c = settings.contact;
  return (
    <section className="pb-16 pt-4">
      <div className="container-x grid lg:grid-cols-3 gap-4">
        <Reveal>
          <div className="h-full rounded-[26px] border border-line bg-gradient-to-br from-card/90 to-espresso/90 p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
            <div className="absolute -bottom-10 -start-10 w-36 h-36 rounded-full bg-[radial-gradient(closest-side,rgba(245,166,35,0.14),transparent)]" />
            <div className="relative">
              <span className="eyebrow mb-2">{fa ? "کافه رویال" : "Royal Coffee"}</span>
              <h3 className="text-xl font-extrabold leading-9">{fa ? h.ctaTitleFa : h.ctaTitleEn}</h3>
              <p className="text-[13px] text-muted mt-2 leading-7">{fa ? h.ctaTextFa : h.ctaTextEn}</p>
            </div>
            <Link href="/about" className="btn-outline self-start relative">
              {t.home.aboutCta}
              <Arrow locale={locale} />
            </Link>
          </div>
        </Reveal>

        <Reveal delay={0.07}>
          <div className="h-full rounded-[26px] border border-line bg-gradient-to-br from-card/90 to-espresso/90 p-6 flex flex-col justify-center gap-4">
            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-2xl bg-amber/12 border border-amber/25 text-amber grid place-items-center shrink-0">
                <Mail className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-lg font-extrabold">{fa ? h.newsletterTitleFa : h.newsletterTitleEn}</h3>
                <p className="text-[12px] text-muted mt-1 leading-6">{fa ? h.newsletterTextFa : h.newsletterTextEn}</p>
              </div>
            </div>
            <NewsletterForm />
          </div>
        </Reveal>

        <Reveal delay={0.14}>
          <div className="h-full rounded-[26px] border border-line bg-gradient-to-br from-card/90 to-espresso/90 p-6">
            <h3 className="text-lg font-extrabold mb-4">{t.contact.info}</h3>
            <ul className="space-y-3.5 text-[13px] text-muted">
              <li className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-amber mt-1 shrink-0" />
                <span className="leading-7">{fa ? c.addressFa : c.addressEn}</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-amber shrink-0" />
                <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} dir="ltr" className="hover:text-amber transition">{c.phone}</a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-amber shrink-0" />
                <a href={`mailto:${c.email}`} dir="ltr" className="hover:text-amber transition">{c.email}</a>
              </li>
              <li className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-amber shrink-0" />
                <span>{fa ? c.hoursFa : c.hoursEn}</span>
              </li>
            </ul>
            <Link href="/contact" className="btn-ghost mt-4 px-0 text-amber">
              {t.nav.contact}
              <Arrow locale={locale} />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function MenuIntroHeader({ title, subtitle, locale }: { title: string; subtitle: string; locale: Locale }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div>
        <span className="eyebrow mb-2">
          <span className="w-6 h-px bg-amber/60" />
          {locale === "fa" ? "منوی رویال" : "Royal menu"}
        </span>
        <h2 className="display text-3xl md:text-[38px]">{title}</h2>
        <p className="text-[13px] text-muted mt-2">{subtitle}</p>
      </div>
      <Link href="/menu" className="btn-ghost text-amber self-start md:self-auto">
        {locale === "fa" ? "مشاهده همه محصولات" : "View all products"}
        <Arrow locale={locale} />
      </Link>
    </div>
  );
}

export { QuickReservation };

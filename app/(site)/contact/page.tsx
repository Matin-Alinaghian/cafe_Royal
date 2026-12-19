import type { Metadata } from "next";
import { Clock, ExternalLink, Github, Instagram, Mail, MapPin, MessageCircle, MessageSquareText, Phone, Send } from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";
import { getSiteSettings } from "@/lib/cms";
import { getDictionary, getLocale } from "@/lib/i18n";
import { prisma } from "@/lib/prisma";
import { breadcrumbLd, graphLd, pageMetadata, siteUrl } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const fa = locale === "fa";
  return pageMetadata({
    locale,
    title: fa ? "تماس با ما" : "Contact us",
    description: fa
      ? "راه‌های ارتباط با کافه رویال؛ تلفن، ایمیل، آدرس، ساعات کاری و فرم تماس آنلاین."
      : "Get in touch with Royal Coffee — phone, email, address, opening hours and an online contact form.",
    path: "/contact",
  });
}

function SocialIcon({ platform }: { platform: string }) {
  const p = platform.toLowerCase();
  if (p === "instagram") return <Instagram className="w-4 h-4" />;
  if (p === "telegram") return <Send className="w-4 h-4" />;
  if (p === "whatsapp") return <MessageCircle className="w-4 h-4" />;
  if (p === "github") return <Github className="w-4 h-4" />;
  if (p === "sms") return <MessageSquareText className="w-4 h-4" />;
  return <Send className="w-4 h-4" />;
}

const socialLabels: Record<string, string> = { instagram: "Instagram", telegram: "Telegram", whatsapp: "WhatsApp", github: "GitHub", sms: "SMS", x: "X", twitter: "Twitter" };

function socialTarget(url: string) {
  return url.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

export default async function ContactPage() {
  const [locale, settings, socials] = await Promise.all([getLocale(), getSiteSettings(), prisma.socialLink.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } })]);
  const t = getDictionary(locale);
  const fa = locale === "fa";
  const c = settings.contact;
  const phones = c.phone.split(/[\/\n,]+/).map((p) => p.trim()).filter(Boolean);
  const rows = [
    { icon: MapPin, title: t.contact.address, value: fa ? c.addressFa : c.addressEn, href: c.mapUrl || undefined, ltr: false },
    ...phones.map((ph) => ({ icon: Phone, title: t.nav.contact, value: ph, href: `tel:${ph.replace(/[^\d+]/g, "")}`, ltr: true })),
    { icon: Mail, title: t.contact.email, value: c.email, href: `mailto:${c.email}`, ltr: true },
    { icon: Clock, title: t.contact.hours, value: fa ? c.hoursFa : c.hoursEn, href: undefined, ltr: false },
  ];
  const jsonLd = graphLd([
    breadcrumbLd([
      { name: fa ? "خانه" : "Home", path: "/" },
      { name: fa ? "تماس با ما" : "Contact us", path: "/contact" },
    ]),
    {
      "@type": "ContactPage",
      name: fa ? "تماس با کافه رویال" : "Contact Royal Coffee",
      url: `${siteUrl()}/contact`,
      inLanguage: fa ? "fa-IR" : "en",
      mainEntity: { "@id": `${siteUrl()}/#cafe` },
    },
  ]);

  return (
    <div className="pt-[104px] pb-16">
      <JsonLd data={jsonLd} />
      <div className="container-x">
        <div className="relative overflow-hidden rounded-[32px] border border-line bg-gradient-to-br from-tone1 via-tone2 to-tone3 p-7 md:p-11 mb-6">
          <div className="absolute -top-24 -end-16 w-72 h-72 rounded-full bg-amber/10 blur-3xl pointer-events-none" />
          <div className="relative max-w-2xl">
            <span className="eyebrow mb-3"><span className="w-6 h-px bg-amber/60" />{fa ? "در خدمت شماییم" : "We're here for you"}</span>
            <h1 className="display text-3xl md:text-[46px]">{t.contact.title}</h1>
            <p className="mt-4 text-muted text-[15px] leading-8">{t.contact.subtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 items-start">
          <ContactForm />
          <aside className="space-y-4">
            <div className="rounded-[26px] border border-line bg-gradient-to-b from-card/90 to-card2/95 p-6">
              <h2 className="text-lg font-extrabold mb-5">{t.contact.info}</h2>
              <ul className="space-y-4">
                {rows.map(({ icon: Icon, title, value, href, ltr }) => (
                  <li key={title} className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-xl bg-amber/10 border border-amber/20 text-amber grid place-items-center shrink-0"><Icon className="w-[18px] h-[18px]" /></span>
                    <div className="min-w-0">
                      <p className="text-[11px] text-muted mb-0.5">{title}</p>
                      {href ? <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="text-[13px] font-semibold leading-7 hover:text-amber transition inline-flex items-start gap-1" dir={ltr ? "ltr" : undefined}>{value}{href.startsWith("http") && <ExternalLink className="w-3 h-3 mt-1.5 shrink-0" />}</a> : <p className="text-[13px] font-semibold leading-7">{value}</p>}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="hairline my-5" />
              <p className="text-xs text-muted mb-3">{t.contact.follow}</p>
              <div className="flex flex-wrap gap-2">
                {socials.map((s) => (
                  <a key={s.id} href={s.url} {...socialTarget(s.url)} aria-label={s.platform} className="inline-flex items-center gap-2 rounded-full border border-line px-3.5 py-2 text-[11.5px] text-cream/80 hover:text-espresso hover:bg-amber hover:border-amber transition"><SocialIcon platform={s.platform} /><span>{socialLabels[s.platform.toLowerCase()] ?? s.platform}</span></a>
                ))}
              </div>
            </div>
            <div className="rounded-[26px] border border-line bg-white/[0.03] overflow-hidden">
              <div className="relative h-36 bg-[radial-gradient(circle_at_30%_40%,rgba(var(--glow-1),.35),transparent_55%),radial-gradient(circle_at_75%_65%,rgba(var(--glow-2),.5),transparent_60%)] grid place-items-center">
                <div className="text-center"><MapPin className="w-7 h-7 text-amber mx-auto" /><p className="text-xs text-cream/75 mt-1">{fa ? "اصفهان، چهارباغ" : "Chaharbagh, Isfahan"}</p></div>
              </div>
              <div className="p-5">
                <p className="text-[12.5px] leading-7 text-muted">{fa ? c.addressFa : c.addressEn}</p>
                {c.mapUrl && <a href={c.mapUrl} target="_blank" rel="noopener noreferrer" className="btn-outline w-full mt-4 text-xs py-2.5"><MapPin className="w-4 h-4" />{fa ? "مسیریابی روی نقشه" : "Open in maps"}<ExternalLink className="w-3.5 h-3.5" /></a>}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

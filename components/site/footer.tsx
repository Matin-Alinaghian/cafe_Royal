import Link from "next/link";
import { Clock, Github, Instagram, Mail, MapPin, MessageCircle, MessageSquareText, Phone, Send, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { NewsletterForm } from "@/components/site/newsletter-form";
import type { SiteSettings } from "@/lib/cms";
import type { Dictionary, Locale } from "@/lib/i18n";

export type FooterLink = { id: string; href: string; labelFa: string; labelEn: string };
export type Social = { id: string; platform: string; url: string };

function SocialIcon({ platform }: { platform: string }) {
  const p = platform.toLowerCase();
  if (p === "instagram") return <Instagram className="w-4 h-4" />;
  if (p === "telegram") return <Send className="w-4 h-4" />;
  if (p === "whatsapp") return <MessageCircle className="w-4 h-4" />;
  if (p === "github") return <Github className="w-4 h-4" />;
  if (p === "sms") return <MessageSquareText className="w-4 h-4" />;
  return <Send className="w-4 h-4" />;
}

export function Footer({
  settings,
  locale,
  t,
  headerLinks,
  footerLinks,
  socials,
}: {
  settings: SiteSettings;
  locale: Locale;
  t: Dictionary;
  headerLinks: FooterLink[];
  footerLinks: FooterLink[];
  socials: Social[];
}) {
  const fa = locale === "fa";
  const year = new Date().getFullYear();
  const yearFa = year.toLocaleString("fa-IR", { useGrouping: false });
  const contact = settings.contact;
  return (
    <footer className="relative mt-10 border-t border-line bg-deep overflow-hidden no-print">
      <div className="absolute -top-28 start-1/4 w-96 h-56 rounded-full bg-[radial-gradient(closest-side,rgba(203,150,102,0.14),transparent)] pointer-events-none" />
      <div className="container-x relative py-14">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_.8fr_.9fr_1.25fr]">
          <div>
            <Logo locale={locale} />
            <p className="mt-5 text-[13px] leading-7 text-muted max-w-sm">{fa ? settings.footer.aboutFa : settings.footer.aboutEn}</p>
            <div className="mt-5 flex items-center gap-2">
              {socials.map((s) => (
                <a
                  key={s.id}
                  href={s.url}
                  target={s.url.startsWith("http") ? "_blank" : undefined}
                  rel={s.url.startsWith("http") ? "noopener noreferrer" : undefined}
                  aria-label={s.platform}
                  className="w-9 h-9 rounded-full border border-line grid place-items-center text-cream/75 hover:text-espresso hover:bg-amber hover:border-amber transition"
                >
                  <SocialIcon platform={s.platform} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-cream mb-4">{t.footer.quickLinks}</h3>
            <ul className="space-y-2.5">
              {headerLinks.map((l) => (
                <li key={l.id}>
                  <Link href={l.href} className="text-[13px] text-muted hover:text-amber transition">
                    {fa ? l.labelFa : l.labelEn}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-cream mb-4">{t.footer.customerService}</h3>
            <ul className="space-y-2.5">
              {footerLinks.map((l) => (
                <li key={l.id}>
                  <Link href={l.href} className="text-[13px] text-muted hover:text-amber transition">
                    {fa ? l.labelFa : l.labelEn}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/contact" className="text-[13px] text-muted hover:text-amber transition">
                  {t.nav.contact}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-cream mb-4">{t.footer.contact}</h3>
            <ul className="space-y-3 text-[13px] text-muted">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber shrink-0 mt-1" />
                <span className="leading-6">{fa ? contact.addressFa : contact.addressEn}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-amber shrink-0 mt-1" />
                <div className="flex flex-col gap-1">
                  {contact.phone.split(/[\/\n,]+/).map((p) => p.trim()).filter(Boolean).map((ph) => (
                    <a key={ph} href={`tel:${ph.replace(/[^\d+]/g, "")}`} dir="ltr" className="hover:text-amber transition">{ph}</a>
                  ))}
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-amber shrink-0" />
                <a href={`mailto:${contact.email}`} dir="ltr" className="hover:text-amber transition">{contact.email}</a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber shrink-0" />
                <span>{fa ? contact.hoursFa : contact.hoursEn}</span>
              </li>
            </ul>
            <div className="mt-5">
              <NewsletterForm compact />
            </div>
          </div>
        </div>

        <div className="hairline my-9" />

        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-[12px] text-muted">
          <p>{fa ? settings.footer.copyrightFa.replace(/©\s*۲۰۲۶/, `© ${yearFa}`) : settings.footer.copyrightEn.replace(/©\s*2026/, `© ${year}`)}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {process.env.ZARINPAL_MERCHANT_ID ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-300/80">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t.footer.paymentNote}
              </span>
            ) : null}
            <Link href="/p/privacy" className="hover:text-amber transition">{t.footer.privacy}</Link>
            <Link href="/p/terms" className="hover:text-amber transition">{t.footer.terms}</Link>
            <Link href="/admin/login" className="hover:text-amber transition">{t.footer.admin}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

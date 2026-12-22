import { Providers } from "@/components/providers";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { SmokeBackground } from "@/components/site/smoke-background";
import { SiteBackdrop } from "@/components/site/site-backdrop";
import { CoffeeBeansBackdrop } from "@/components/site/coffee-beans-backdrop";
import { getCustomerSession } from "@/lib/auth";
import { getSiteSettings } from "@/lib/cms";
import { getDictionary, getLocale } from "@/lib/i18n";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [locale, settings, session, navRows, socialRows] = await Promise.all([
    getLocale(),
    getSiteSettings(),
    getCustomerSession(),
    prisma.navigationItem.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.socialLink.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const t = getDictionary(locale);
  const dir = locale === "fa" ? "rtl" : "ltr";
  const headerLinks = navRows.filter((n) => n.location === "header").map((n) => ({ id: n.id, href: n.href, labelFa: n.labelFa, labelEn: n.labelEn }));
  const footerLinks = navRows.filter((n) => n.location === "footer").map((n) => ({ id: n.id, href: n.href, labelFa: n.labelFa, labelEn: n.labelEn }));
  const socials = socialRows.map((s) => ({ id: s.id, platform: s.platform, url: s.url }));

  return (
    <Providers locale={locale} dict={t} dir={dir}>
      <div className="relative flex min-h-screen flex-col">
        <SiteBackdrop />
        <CoffeeBeansBackdrop />
        <SmokeBackground />
        <Header navItems={headerLinks} user={session ? { name: session.name } : null} />
        <main className="relative z-10 flex-1">{children}</main>
        <div className="relative z-10">
          <Footer settings={settings} locale={locale} t={t} headerLinks={headerLinks} footerLinks={footerLinks} socials={socials} />
        </div>
      </div>
    </Providers>
  );
}

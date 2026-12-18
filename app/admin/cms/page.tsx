import { redirect } from "next/navigation";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/cms";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminPageHeader } from "@/components/admin/ui";
import { CmsClient, type BannerRow, type CmsPageRow, type NavRow, type SocialRow } from "@/components/admin/cms-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "مدیریت محتوا" };

export default async function AdminCmsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "cms.manage")) return <AdminAccessDenied />;
  const [settings, pages, banners, nav, socials] = await Promise.all([
    getSiteSettings(),
    prisma.cmsPage.findMany({ orderBy: { updatedAt: "desc" } }),
    prisma.banner.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.navigationItem.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.socialLink.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const pageRows: CmsPageRow[] = pages.map((p) => ({ slug: p.slug, titleFa: p.titleFa, titleEn: p.titleEn, contentFa: p.contentFa, contentEn: p.contentEn, metaTitleFa: p.metaTitleFa ?? "", metaTitleEn: p.metaTitleEn ?? "", metaDescriptionFa: p.metaDescriptionFa ?? "", metaDescriptionEn: p.metaDescriptionEn ?? "", isPublished: p.isPublished, updatedAt: p.updatedAt.toISOString() }));
  const bannerRows: BannerRow[] = banners.map((b) => ({ titleFa: b.titleFa, titleEn: b.titleEn, subtitleFa: b.subtitleFa ?? "", subtitleEn: b.subtitleEn ?? "", imageUrl: b.imageUrl, link: b.link ?? "", ctaFa: b.ctaFa ?? "", ctaEn: b.ctaEn ?? "", placement: b.placement, isActive: b.isActive }));
  const navRows: NavRow[] = nav.map((n) => ({ labelFa: n.labelFa, labelEn: n.labelEn, href: n.href, location: n.location === "footer" ? "footer" : "header", isActive: n.isActive }));
  const socialRows: SocialRow[] = socials.map((s) => ({ platform: s.platform, url: s.url, isActive: s.isActive }));
  return (
    <div>
      <AdminPageHeader title="مدیریت محتوای سایت (CMS)" subtitle="متن‌ها، تصاویر، صفحات، بنرها، منو و شبکه‌های اجتماعی سایت را بدون نیاز به کدنویسی ویرایش کنید. تغییرات فوراً روی سایت اعمال می‌شود." />
      <CmsClient settings={settings} pages={pageRows} banners={bannerRows} nav={navRows} socials={socialRows} />
    </div>
  );
}

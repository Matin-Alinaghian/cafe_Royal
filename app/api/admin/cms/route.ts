import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { DEFAULT_SETTINGS, saveSetting, type SettingKey } from "@/lib/cms";
import { bannerSchema, cmsPageSchema, navItemSchema, socialLinkSchema } from "@/lib/validators";
import { fail, isErrorResponse, logActivity, ok, readJson, requireAdmin, zodMessage } from "@/lib/api";

const themeSchema = z.object({
  espresso: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  darkBrown: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  coffee: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  caramel: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  amber: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  cream: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});
const highlightSchema = z.object({
  icon: z.string().trim().min(1).max(30),
  titleFa: z.string().trim().min(1).max(80), titleEn: z.string().trim().min(1).max(80),
  textFa: z.string().trim().min(1).max(200), textEn: z.string().trim().min(1).max(200),
});
const gallerySchema = z.object({
  image: z.string().trim().min(1).max(500), captionFa: z.string().trim().max(100), captionEn: z.string().trim().max(100), link: z.string().trim().max(500).optional().default(""),
});

export async function PUT(req: Request) {
  const admin = await requireAdmin("cms.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const type = typeof body?.type === "string" ? body.type : "";

  try {
    if (type === "setting") {
      const key = typeof body?.key === "string" ? body.key : "";
      if (!(key in DEFAULT_SETTINGS)) return fail("بخش تنظیمات معتبر نیست.", 400);
      const value = body?.value;
      if (key === "theme") {
        const parsed = themeSchema.safeParse(value);
        if (!parsed.success) return fail("کدهای رنگ باید در قالب #RRGGBB باشند.", 400);
        await saveSetting("theme", parsed.data);
      } else if (key === "highlights") {
        const parsed = z.array(highlightSchema).min(1).max(12).safeParse(value);
        if (!parsed.success) return fail("اطلاعات کارت‌های ویژگی‌ها کامل نیست.", 400);
        await saveSetting("highlights", parsed.data);
      } else if (key === "gallery") {
        const parsed = z.array(gallerySchema).min(1).max(12).safeParse(value);
        if (!parsed.success) return fail("اطلاعات گالری کامل نیست.", 400);
        await saveSetting("gallery", parsed.data);
      } else {
        const defaults = DEFAULT_SETTINGS[key as Exclude<SettingKey, "theme" | "highlights" | "gallery">] as Record<string, unknown>;
        if (!value || typeof value !== "object" || Array.isArray(value)) return fail("ساختار تنظیمات معتبر نیست.", 400);
        const incoming = value as Record<string, unknown>;
        const merged: Record<string, unknown> = { ...defaults };
        for (const k of Object.keys(defaults)) {
          if (typeof incoming[k] === "string") merged[k] = (incoming[k] as string).slice(0, 20000);
        }
        await saveSetting(key as SettingKey, merged);
      }
      await logActivity(admin.id, "UPDATE", "cms-setting", key, undefined, req);
      return ok({ ok: true });
    }

    if (type === "page") {
      const parsed = cmsPageSchema.safeParse(body?.page);
      if (!parsed.success) return fail(zodMessage(parsed.error), 400);
      const p = parsed.data;
      const page = await prisma.cmsPage.upsert({
        where: { slug: p.slug },
        update: { titleFa: p.titleFa, titleEn: p.titleEn, contentFa: p.contentFa, contentEn: p.contentEn, metaTitleFa: p.metaTitleFa || null, metaTitleEn: p.metaTitleEn || null, metaDescriptionFa: p.metaDescriptionFa || null, metaDescriptionEn: p.metaDescriptionEn || null, isPublished: p.isPublished },
        create: { slug: p.slug, titleFa: p.titleFa, titleEn: p.titleEn, contentFa: p.contentFa, contentEn: p.contentEn, metaTitleFa: p.metaTitleFa || null, metaTitleEn: p.metaTitleEn || null, metaDescriptionFa: p.metaDescriptionFa || null, metaDescriptionEn: p.metaDescriptionEn || null, isPublished: p.isPublished },
      });
      await logActivity(admin.id, "UPDATE", "cms-page", page.slug, { title: page.titleFa }, req);
      return ok({ page });
    }

    if (type === "banners") {
      const parsed = z.array(bannerSchema).max(20).safeParse(body?.items);
      if (!parsed.success) return fail(zodMessage(parsed.error), 400);
      await prisma.$transaction(async (tx) => {
        await tx.banner.deleteMany();
        if (parsed.data.length) {
          await tx.banner.createMany({ data: parsed.data.map((b, i) => ({ ...b, subtitleFa: b.subtitleFa || null, subtitleEn: b.subtitleEn || null, link: b.link || null, ctaFa: b.ctaFa || null, ctaEn: b.ctaEn || null, sortOrder: i })) });
        }
      });
      await logActivity(admin.id, "UPDATE", "banners", null, { count: parsed.data.length }, req);
      return ok({ ok: true });
    }

    if (type === "navigation") {
      const parsed = z.array(navItemSchema).max(30).safeParse(body?.items);
      if (!parsed.success) return fail(zodMessage(parsed.error), 400);
      await prisma.$transaction(async (tx) => {
        await tx.navigationItem.deleteMany();
        if (parsed.data.length) await tx.navigationItem.createMany({ data: parsed.data.map((n, i) => ({ ...n, sortOrder: i + 1 })) });
      });
      await logActivity(admin.id, "UPDATE", "navigation", null, { count: parsed.data.length }, req);
      return ok({ ok: true });
    }

    if (type === "socials") {
      const parsed = z.array(socialLinkSchema).max(20).safeParse(body?.items);
      if (!parsed.success) return fail(zodMessage(parsed.error), 400);
      await prisma.$transaction(async (tx) => {
        await tx.socialLink.deleteMany();
        if (parsed.data.length) await tx.socialLink.createMany({ data: parsed.data.map((s, i) => ({ ...s, sortOrder: i + 1 })) });
      });
      await logActivity(admin.id, "UPDATE", "social-links", null, { count: parsed.data.length }, req);
      return ok({ ok: true });
    }

    return fail("نوع عملیات محتوایی معتبر نیست.", 400);
  } catch (error) {
    console.error("[admin:cms]", error);
    return fail("ذخیره تغییرات محتوا انجام نشد.", 500);
  }
}

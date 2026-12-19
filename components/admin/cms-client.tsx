"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Image as ImageIcon, Layers, Loader2, Megaphone, Palette, Plus, Save, Share2, Trash2 } from "lucide-react";
import { useToast } from "@/components/providers";
import type { GalleryItem, Highlight, SiteSettings } from "@/lib/cms";

export type CmsPageRow = { slug: string; titleFa: string; titleEn: string; contentFa: string; contentEn: string; metaTitleFa: string; metaTitleEn: string; metaDescriptionFa: string; metaDescriptionEn: string; isPublished: boolean; updatedAt: string };
export type BannerRow = { titleFa: string; titleEn: string; subtitleFa: string; subtitleEn: string; imageUrl: string; link: string; ctaFa: string; ctaEn: string; placement: string; isActive: boolean };
export type NavRow = { labelFa: string; labelEn: string; href: string; location: "header" | "footer"; isActive: boolean };
export type SocialRow = { platform: string; url: string; isActive: boolean };

type Tab = "home" | "about" | "contact" | "footer" | "seo" | "theme" | "highlights" | "gallery" | "pages" | "banners" | "nav" | "socials";
const TABS: { id: Tab; label: string; icon: typeof Layers }[] = [
  { id: "home", label: "صفحه اصلی", icon: Layers },
  { id: "about", label: "درباره ما", icon: FileText },
  { id: "contact", label: "تماس و اطلاعات", icon: Megaphone },
  { id: "footer", label: "فوتر", icon: FileText },
  { id: "seo", label: "سئو", icon: Share2 },
  { id: "theme", label: "رنگ‌بندی", icon: Palette },
  { id: "highlights", label: "ویژگی‌ها", icon: Layers },
  { id: "gallery", label: "گالری", icon: ImageIcon },
  { id: "pages", label: "صفحات سایت", icon: FileText },
  { id: "banners", label: "بنرها", icon: Megaphone },
  { id: "nav", label: "منوی سایت", icon: Layers },
  { id: "socials", label: "شبکه‌های اجتماعی", icon: Share2 },
];
const LONG = /Text|Story|Description|about|Subtitle|story/i;
const THEME_LABELS: Record<string, string> = { espresso: "قهوه‌ای تیره (پس‌زمینه)", darkBrown: "قهوه‌ای شکلاتی", coffee: "قهوه‌ای متوسط", caramel: "کارامل", amber: "کهربایی (رنگ اصلی)", cream: "کرم (متن)" };
const emptyPage: CmsPageRow = { slug: "", titleFa: "", titleEn: "", contentFa: "", contentEn: "", metaTitleFa: "", metaTitleEn: "", metaDescriptionFa: "", metaDescriptionEn: "", isPublished: true, updatedAt: new Date().toISOString() };
const emptyBanner: BannerRow = { titleFa: "", titleEn: "", subtitleFa: "", subtitleEn: "", imageUrl: "", link: "/menu", ctaFa: "مشاهده", ctaEn: "View", placement: "home_offer", isActive: true };

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <div><label className="label text-[11.5px]">{label}</label>{children}</div>; }

export function CmsClient({ settings, pages: pagesProp, banners: bannersProp, nav: navProp, socials: socialsProp }: { settings: SiteSettings; pages: CmsPageRow[]; banners: BannerRow[]; nav: NavRow[]; socials: SocialRow[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("home");
  const [saving, setSaving] = useState<string | null>(null);
  const [s, setS] = useState(() => ({ home: settings.home, about: settings.about, contact: settings.contact, footer: settings.footer, seo: settings.seo, theme: settings.theme, highlights: settings.highlights, gallery: settings.gallery }));
  const [pages, setPages] = useState<CmsPageRow[]>(pagesProp);
  const [pageEdit, setPageEdit] = useState<CmsPageRow | null>(null);
  const [pageIsNew, setPageIsNew] = useState(false);
  const [banners, setBanners] = useState<BannerRow[]>(bannersProp);
  const [nav, setNav] = useState<NavRow[]>(navProp);
  const [socials, setSocials] = useState<SocialRow[]>(socialsProp);

  async function putCms(payload: Record<string, unknown>, key: string, success: string): Promise<boolean> {
    setSaving(key);
    try {
      const res = await fetch("/api/admin/cms", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ذخیره تغییرات محتوا انجام نشد.");
      toast(success);
      router.refresh();
      return true;
    } catch (err) { toast(err instanceof Error ? err.message : "ذخیره تغییرات محتوا انجام نشد.", "error"); return false; } finally { setSaving(null); }
  }
  const SaveBtn = ({ k, onClick, label = "ذخیره تغییرات" }: { k: string; onClick: () => void; label?: string }) => (
    <button onClick={onClick} disabled={saving !== null} className="btn-primary text-sm py-2.5 px-6">{saving === k ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}{saving === k ? "در حال ذخیره..." : label}</button>
  );

  function ObjectSection({ section, keys }: { section: "home" | "about" | "contact" | "footer" | "seo"; keys: string[] }) {
    const values = s[section] as unknown as Record<string, string>;
    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-line bg-white/[0.025] p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5"><div><h3 className="font-extrabold text-sm">{TABS.find((t) => t.id === section)?.label}</h3><p className="text-[11px] text-muted mt-1">فیلدهای دارای Fa برای نسخه فارسی و فیلدهای دارای En برای نسخه انگلیسی هستند. تغییرات پس از ذخیره بلافاصله در سایت اعمال می‌شود.</p></div></div>
          <div className="grid md:grid-cols-2 gap-4">
            {keys.map((k) => {
              const v = values[k] ?? ""; const long = LONG.test(k) || v.length > 75; const label = k.replace(/(Fa|En|Title|Subtitle|Text)$/g, (m) => ` · ${m.startsWith("Fa") ? "فارسی" : m.startsWith("En") ? "انگلیسی" : m}`).replace(/([A-Z])/g, " $1");
              return <Field key={k} label={label}>{long ? <textarea rows={k.toLowerCase().includes("story") ? 7 : 3} value={v} onChange={(e) => setS((p) => ({ ...p, [section]: { ...p[section], [k]: e.target.value } }))} className="input resize-y text-[13px] leading-7" dir={k.endsWith("En") ? "ltr" : undefined} /> : <input value={v} onChange={(e) => setS((p) => ({ ...p, [section]: { ...p[section], [k]: e.target.value } }))} className="input text-[13px]" dir={k.endsWith("En") ? "ltr" : undefined} />}</Field>;
            })}
          </div>
        </div>
        <SaveBtn k={section} onClick={() => putCms({ type: "setting", key: section, value: s[section] }, section, "تغییرات با موفقیت ذخیره شد.")} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-6 rounded-2xl border border-line bg-white/[0.025] p-2">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)} className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-[12px] font-semibold transition ${tab === id ? "bg-amber/12 text-amber border border-amber/25" : "text-muted hover:text-cream hover:bg-white/[0.04] border border-transparent"}`}><Icon className="w-3.5 h-3.5" />{label}</button>
        ))}
      </div>

      {tab === "home" && <ObjectSection section="home" keys={Object.keys(s.home)} />}
      {tab === "about" && <ObjectSection section="about" keys={Object.keys(s.about)} />}
      {tab === "contact" && <ObjectSection section="contact" keys={Object.keys(s.contact)} />}
      {tab === "footer" && <ObjectSection section="footer" keys={Object.keys(s.footer)} />}
      {tab === "seo" && <ObjectSection section="seo" keys={Object.keys(s.seo)} />}

      {tab === "theme" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-line bg-white/[0.025] p-5 md:p-6">
            <h3 className="font-extrabold text-sm mb-1">پالت رنگی برند</h3><p className="text-[11px] text-muted mb-5 leading-6">این رنگ‌ها به صورت متغیرهای CSS در کل سایت اعمال می‌شوند. پس از ذخیره، صفحه را بازخوانی کنید تا تغییرات را ببینید.</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(s.theme).map(([k, v]) => (
                <div key={k} className="rounded-xl border border-line bg-black/20 p-3.5 flex items-center gap-3">
                  <input type="color" value={v} onChange={(e) => setS((p) => ({ ...p, theme: { ...p.theme, [k]: e.target.value } }))} className="w-11 h-11 rounded-lg bg-transparent border border-line cursor-pointer" aria-label={THEME_LABELS[k] ?? k} />
                  <div className="min-w-0"><p className="text-[12px] font-bold">{THEME_LABELS[k] ?? k}</p><input value={v} onChange={(e) => setS((p) => ({ ...p, theme: { ...p.theme, [k]: e.target.value } }))} dir="ltr" className="input !py-1 !px-2 text-[11px] mt-1.5 uppercase" maxLength={7} /></div>
                </div>
              ))}
            </div>
          </div>
          <SaveBtn k="theme" onClick={() => putCms({ type: "setting", key: "theme", value: s.theme }, "theme", "پالت رنگی ذخیره شد.")} />
        </div>
      )}

      {tab === "highlights" && (() => { const setH = (arr: Highlight[]) => setS((p) => ({ ...p, highlights: arr })); return (
        <div className="space-y-5">
          <div className="rounded-2xl border border-line bg-white/[0.025] p-5 md:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-extrabold text-sm">کارت‌های «چرا کافه رویال؟»</h3><p className="text-[11px] text-muted mt-1">حداقل ۱ و حداکثر ۱۲ کارت. شش کارت اول در صفحه درباره ما نیز نمایش داده می‌شوند.</p></div><button type="button" onClick={() => setH([...s.highlights, { icon: "coffee", titleFa: "", titleEn: "", textFa: "", textEn: "" }])} className="btn-outline text-xs px-3 py-2"><Plus className="w-4 h-4" />افزودن کارت</button></div>
            {s.highlights.map((h, i) => (
              <div key={i} className="rounded-xl border border-line bg-black/20 p-4 space-y-3">
                <div className="flex items-center justify-between"><p className="text-xs font-bold text-amber">کارت {i + 1}</p><button type="button" onClick={() => setH(s.highlights.filter((_, idx) => idx !== i))} disabled={s.highlights.length <= 1} className="w-8 h-8 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300 disabled:opacity-30" title="حذف"><Trash2 className="w-3.5 h-3.5" /></button></div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <Field label="آیکون"><input value={h.icon} onChange={(e) => setH(s.highlights.map((x, idx) => idx === i ? { ...x, icon: e.target.value } : x))} className="input text-xs" dir="ltr" placeholder="truck, shield, coffee..." /></Field>
                  <Field label="عنوان فارسی *"><input value={h.titleFa} onChange={(e) => setH(s.highlights.map((x, idx) => idx === i ? { ...x, titleFa: e.target.value } : x))} className="input text-xs" /></Field>
                  <Field label="عنوان انگلیسی *"><input value={h.titleEn} onChange={(e) => setH(s.highlights.map((x, idx) => idx === i ? { ...x, titleEn: e.target.value } : x))} className="input text-xs text-start" dir="ltr" /></Field>
                  <Field label="آیکون‌های مجاز"><p className="text-[10.5px] text-muted leading-5 pt-1">truck, shield, calendar, coffee, award, heart, star, clock</p></Field>
                  <Field label="متن فارسی *"><textarea rows={2} value={h.textFa} onChange={(e) => setH(s.highlights.map((x, idx) => idx === i ? { ...x, textFa: e.target.value } : x))} className="input text-xs resize-none" /></Field>
                  <Field label="متن انگلیسی *"><textarea rows={2} dir="ltr" value={h.textEn} onChange={(e) => setH(s.highlights.map((x, idx) => idx === i ? { ...x, textEn: e.target.value } : x))} className="input text-xs text-start resize-none" /></Field>
                </div>
              </div>
            ))}
          </div>
          <SaveBtn k="highlights" onClick={() => putCms({ type: "setting", key: "highlights", value: s.highlights }, "highlights", "کارت‌های ویژگی‌ها ذخیره شد.")} />
        </div>
      ); })()}

      {tab === "gallery" && (() => { const setG = (arr: GalleryItem[]) => setS((p) => ({ ...p, gallery: arr })); return (
        <div className="space-y-5">
          <div className="rounded-2xl border border-line bg-white/[0.025] p-5 md:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-extrabold text-sm">گالری لحظه‌های رویال</h3><p className="text-[11px] text-muted mt-1">تصاویر بخش گالری صفحه اصلی. اگر لینک اینستاگرام خالی باشد، کارت به صفحه اینستاگرام کافه لینک می‌شود.</p></div><button type="button" onClick={() => setG([...s.gallery, { image: "", captionFa: "", captionEn: "", link: "" }])} className="btn-outline text-xs px-3 py-2"><Plus className="w-4 h-4" />افزودن تصویر</button></div>
            {s.gallery.map((g, i) => (
              <div key={i} className="rounded-xl border border-line bg-black/20 p-4 grid md:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                <Field label="آدرس تصویر *"><input value={g.image} onChange={(e) => setG(s.gallery.map((x, idx) => idx === i ? { ...x, image: e.target.value } : x))} className="input text-xs text-start" dir="ltr" /></Field>
                <Field label="کپشن فارسی *"><input value={g.captionFa} onChange={(e) => setG(s.gallery.map((x, idx) => idx === i ? { ...x, captionFa: e.target.value } : x))} className="input text-xs" /></Field>
                <Field label="کپشن انگلیسی *"><input value={g.captionEn} onChange={(e) => setG(s.gallery.map((x, idx) => idx === i ? { ...x, captionEn: e.target.value } : x))} className="input text-xs text-start" dir="ltr" /></Field>
                <div className="flex items-end gap-2"><div className="flex-1"><Field label="لینک (اختیاری)"><input value={g.link ?? ""} onChange={(e) => setG(s.gallery.map((x, idx) => idx === i ? { ...x, link: e.target.value } : x))} className="input text-xs text-start" dir="ltr" /></Field></div><button type="button" onClick={() => setG(s.gallery.filter((_, idx) => idx !== i))} disabled={s.gallery.length <= 1} className="w-9 h-9 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300 disabled:opacity-30 shrink-0" title="حذف"><Trash2 className="w-3.5 h-3.5" /></button></div>
              </div>
            ))}
          </div>
          <SaveBtn k="gallery" onClick={() => putCms({ type: "setting", key: "gallery", value: s.gallery.map((g) => ({ image: g.image, captionFa: g.captionFa, captionEn: g.captionEn, link: g.link || "" })) }, "gallery", "گالری ذخیره شد.")} />
        </div>
      ); })()}

      {tab === "pages" && (
        <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-5 items-start">
          <div className="rounded-2xl border border-line bg-white/[0.025] p-3 space-y-1">
            <button onClick={() => { setPageEdit({ ...emptyPage }); setPageIsNew(true); }} className="btn-primary w-full text-xs py-2.5 mb-2"><Plus className="w-4 h-4" />صفحه جدید</button>
            {pages.map((p) => (
              <button key={p.slug} onClick={() => { setPageEdit({ ...p }); setPageIsNew(false); }} className={`w-full text-start rounded-xl px-3.5 py-3 transition ${pageEdit?.slug === p.slug ? "bg-amber/12 border border-amber/25" : "border border-transparent hover:bg-white/[0.04]"}`}><p className="text-[12.5px] font-bold">{p.titleFa}</p><p className="text-[10.5px] text-muted mt-1" dir="ltr">/p/{p.slug} · {p.isPublished ? "منتشرشده" : "پیش‌نویس"}</p></button>
            ))}
            {pages.length === 0 && <p className="text-[11.5px] text-muted p-3">صفحه‌ای ثبت نشده است.</p>}
          </div>
          {pageEdit ? (
            <div className="rounded-2xl border border-line bg-white/[0.025] p-5 md:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-extrabold text-sm">{pageIsNew ? "ایجاد صفحه جدید" : `ویرایش صفحه /p/${pageEdit.slug}`}</h3>{!pageIsNew && <a href={`/p/${pageEdit.slug}`} target="_blank" className="text-[11.5px] text-amber hover:underline">مشاهده در سایت ↗</a>}</div>
              <div className="grid sm:grid-cols-3 gap-4">
                <Field label="نامک (فقط حروف انگلیسی کوچک و خط تیره) *"><input value={pageEdit.slug} disabled={!pageIsNew} onChange={(e) => setPageEdit({ ...pageEdit, slug: e.target.value })} className="input text-start disabled:opacity-60" dir="ltr" placeholder="privacy-policy" /></Field>
                <Field label="عنوان فارسی *"><input value={pageEdit.titleFa} onChange={(e) => setPageEdit({ ...pageEdit, titleFa: e.target.value })} className="input" /></Field>
                <Field label="عنوان انگلیسی *"><input value={pageEdit.titleEn} onChange={(e) => setPageEdit({ ...pageEdit, titleEn: e.target.value })} className="input text-start" dir="ltr" /></Field>
              </div>
              <Field label="متن فارسی * (پاراگراف‌ها را با یک خط خالی از هم جدا کنید)"><textarea rows={8} value={pageEdit.contentFa} onChange={(e) => setPageEdit({ ...pageEdit, contentFa: e.target.value })} className="input resize-y leading-8" /></Field>
              <Field label="متن انگلیسی *"><textarea rows={8} dir="ltr" value={pageEdit.contentEn} onChange={(e) => setPageEdit({ ...pageEdit, contentEn: e.target.value })} className="input text-start resize-y leading-7" /></Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="عنوان سئو فارسی"><input value={pageEdit.metaTitleFa} onChange={(e) => setPageEdit({ ...pageEdit, metaTitleFa: e.target.value })} className="input" /></Field>
                <Field label="عنوان سئو انگلیسی"><input dir="ltr" value={pageEdit.metaTitleEn} onChange={(e) => setPageEdit({ ...pageEdit, metaTitleEn: e.target.value })} className="input text-start" /></Field>
                <Field label="توضیح سئو فارسی"><textarea rows={2} value={pageEdit.metaDescriptionFa} onChange={(e) => setPageEdit({ ...pageEdit, metaDescriptionFa: e.target.value })} className="input resize-none" /></Field>
                <Field label="توضیح سئو انگلیسی"><textarea rows={2} dir="ltr" value={pageEdit.metaDescriptionEn} onChange={(e) => setPageEdit({ ...pageEdit, metaDescriptionEn: e.target.value })} className="input text-start resize-none" /></Field>
              </div>
              <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" className="accent-[var(--amber)]" checked={pageEdit.isPublished} onChange={(e) => setPageEdit({ ...pageEdit, isPublished: e.target.checked })} />صفحه منتشر شود (در صورت غیرفعال بودن، صفحه در سایت نمایش داده نمی‌شود)</label>
              <div className="flex gap-2">
                <button disabled={saving !== null} onClick={async () => { const ok = await putCms({ type: "page", page: { ...pageEdit, metaTitleFa: pageEdit.metaTitleFa || null, metaTitleEn: pageEdit.metaTitleEn || null, metaDescriptionFa: pageEdit.metaDescriptionFa || null, metaDescriptionEn: pageEdit.metaDescriptionEn || null } }, "page", "صفحه ذخیره شد."); if (ok) { setPages((prev) => { const exists = prev.some((p) => p.slug === pageEdit.slug); return exists ? prev.map((p) => p.slug === pageEdit.slug ? pageEdit : p) : [...prev, pageEdit]; }); setPageIsNew(false); } }} className="btn-primary text-sm py-2.5 px-6">{saving === "page" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}{saving === "page" ? "در حال ذخیره..." : "ذخیره صفحه"}</button>
                <button onClick={() => setPageEdit(null)} className="btn-outline text-sm py-2.5">بستن</button>
              </div>
            </div>
          ) : <div className="rounded-2xl border border-dashed border-line py-16 text-center text-xs text-muted">یک صفحه را از فهرست انتخاب کنید یا صفحه جدیدی بسازید.<br /><span className="text-[10.5px]">صفحات برای قوانین، حریم خصوصی و شرایط استفاده استفاده می‌شوند.</span></div>}
        </div>
      )}

      {tab === "banners" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-line bg-white/[0.025] p-5 md:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-extrabold text-sm">بنرهای تبلیغاتی</h3><p className="text-[11px] text-muted mt-1">بنرهای فعال با جایگاه <span dir="ltr" className="text-amber">home_offer</span> در بخش پیشنهادهای ویژه صفحه اصلی نمایش داده می‌شوند.</p></div><button type="button" onClick={() => setBanners([...banners, { ...emptyBanner }])} className="btn-outline text-xs px-3 py-2"><Plus className="w-4 h-4" />افزودن بنر</button></div>
            {banners.length === 0 && <p className="text-xs text-muted">بنری ثبت نشده است.</p>}
            {banners.map((b, i) => (
              <div key={i} className="rounded-xl border border-line bg-black/20 p-4 space-y-3">
                <div className="flex items-center justify-between"><p className="text-xs font-bold text-amber">بنر {i + 1}</p><button type="button" onClick={() => setBanners(banners.filter((_, idx) => idx !== i))} className="w-8 h-8 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300" title="حذف"><Trash2 className="w-3.5 h-3.5" /></button></div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <Field label="عنوان فارسی *"><input value={b.titleFa} onChange={(e) => setBanners(banners.map((x, idx) => idx === i ? { ...x, titleFa: e.target.value } : x))} className="input text-xs" /></Field>
                  <Field label="عنوان انگلیسی *"><input dir="ltr" value={b.titleEn} onChange={(e) => setBanners(banners.map((x, idx) => idx === i ? { ...x, titleEn: e.target.value } : x))} className="input text-xs text-start" /></Field>
                  <Field label="تصویر بنر *"><input dir="ltr" value={b.imageUrl} onChange={(e) => setBanners(banners.map((x, idx) => idx === i ? { ...x, imageUrl: e.target.value } : x))} className="input text-xs text-start" placeholder="/images/latte.webp" /></Field>
                  <Field label="زیرعنوان فارسی"><input value={b.subtitleFa} onChange={(e) => setBanners(banners.map((x, idx) => idx === i ? { ...x, subtitleFa: e.target.value } : x))} className="input text-xs" /></Field>
                  <Field label="زیرعنوان انگلیسی"><input dir="ltr" value={b.subtitleEn} onChange={(e) => setBanners(banners.map((x, idx) => idx === i ? { ...x, subtitleEn: e.target.value } : x))} className="input text-xs text-start" /></Field>
                  <Field label="لینک"><input dir="ltr" value={b.link} onChange={(e) => setBanners(banners.map((x, idx) => idx === i ? { ...x, link: e.target.value } : x))} className="input text-xs text-start" placeholder="/menu" /></Field>
                  <Field label="متن دکمه فارسی"><input value={b.ctaFa} onChange={(e) => setBanners(banners.map((x, idx) => idx === i ? { ...x, ctaFa: e.target.value } : x))} className="input text-xs" /></Field>
                  <Field label="متن دکمه انگلیسی"><input dir="ltr" value={b.ctaEn} onChange={(e) => setBanners(banners.map((x, idx) => idx === i ? { ...x, ctaEn: e.target.value } : x))} className="input text-xs text-start" /></Field>
                  <Field label="جایگاه نمایش"><input dir="ltr" value={b.placement} onChange={(e) => setBanners(banners.map((x, idx) => idx === i ? { ...x, placement: e.target.value } : x))} className="input text-xs text-start" /></Field>
                </div>
                <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" className="accent-[var(--amber)]" checked={b.isActive} onChange={(e) => setBanners(banners.map((x, idx) => idx === i ? { ...x, isActive: e.target.checked } : x))} />بنر فعال باشد</label>
              </div>
            ))}
          </div>
          <SaveBtn k="banners" onClick={() => putCms({ type: "banners", items: banners.map((b) => ({ ...b, subtitleFa: b.subtitleFa || null, subtitleEn: b.subtitleEn || null, link: b.link || null, ctaFa: b.ctaFa || null, ctaEn: b.ctaEn || null })) }, "banners", "بنرها ذخیره شدند.")} />
        </div>
      )}

      {tab === "nav" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-line bg-white/[0.025] p-5 md:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-extrabold text-sm">منوی هدر و فوتر</h3><p className="text-[11px] text-muted mt-1">لینک‌های ناوبری سایت را مدیریت کنید. ترتیب ردیف‌ها ترتیب نمایش در منو است.</p></div><button type="button" onClick={() => setNav([...nav, { labelFa: "", labelEn: "", href: "/", location: "header", isActive: true }])} className="btn-outline text-xs px-3 py-2"><Plus className="w-4 h-4" />افزودن لینک</button></div>
            {nav.length === 0 && <p className="text-xs text-muted">لینکی ثبت نشده است.</p>}
            {nav.map((n, i) => (
              <div key={i} className="rounded-xl border border-line bg-black/20 p-3.5 grid sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_120px_auto_auto] gap-3 items-end">
                <Field label="عنوان فارسی *"><input value={n.labelFa} onChange={(e) => setNav(nav.map((x, idx) => idx === i ? { ...x, labelFa: e.target.value } : x))} className="input text-xs" /></Field>
                <Field label="عنوان انگلیسی *"><input dir="ltr" value={n.labelEn} onChange={(e) => setNav(nav.map((x, idx) => idx === i ? { ...x, labelEn: e.target.value } : x))} className="input text-xs text-start" /></Field>
                <Field label="لینک *"><input dir="ltr" value={n.href} onChange={(e) => setNav(nav.map((x, idx) => idx === i ? { ...x, href: e.target.value } : x))} className="input text-xs text-start" placeholder="/menu" /></Field>
                <Field label="محل نمایش"><select value={n.location} onChange={(e) => setNav(nav.map((x, idx) => idx === i ? { ...x, location: e.target.value as "header" | "footer" } : x))} className="input text-xs"><option value="header">هدر</option><option value="footer">فوتر</option></select></Field>
                <label className="flex items-center gap-1.5 text-[11px] text-muted pb-3"><input type="checkbox" className="accent-[var(--amber)]" checked={n.isActive} onChange={(e) => setNav(nav.map((x, idx) => idx === i ? { ...x, isActive: e.target.checked } : x))} />فعال</label>
                <button type="button" onClick={() => setNav(nav.filter((_, idx) => idx !== i))} className="w-9 h-9 mb-0.5 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300" title="حذف"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
          <SaveBtn k="nav" onClick={() => putCms({ type: "navigation", items: nav }, "nav", "منوی سایت ذخیره شد.")} />
        </div>
      )}

      {tab === "socials" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-line bg-white/[0.025] p-5 md:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-extrabold text-sm">شبکه‌های اجتماعی</h3><p className="text-[11px] text-muted mt-1">پلتفرم‌های پشتیبانی‌شده: instagram ، telegram ، whatsapp ، github ، sms ، youtube ، linkedin</p></div><button type="button" onClick={() => setSocials([...socials, { platform: "instagram", url: "", isActive: true }])} className="btn-outline text-xs px-3 py-2"><Plus className="w-4 h-4" />افزودن شبکه</button></div>
            {socials.length === 0 && <p className="text-xs text-muted">شبکه اجتماعی ثبت نشده است.</p>}
            {socials.map((sc, i) => (
              <div key={i} className="rounded-xl border border-line bg-black/20 p-3.5 grid grid-cols-1 sm:grid-cols-[170px_1fr_auto_auto] gap-3 items-end">
                <Field label="پلتفرم *"><input dir="ltr" value={sc.platform} onChange={(e) => setSocials(socials.map((x, idx) => idx === i ? { ...x, platform: e.target.value } : x))} className="input text-xs text-start" /></Field>
                <Field label="آدرس کامل صفحه *"><input dir="ltr" value={sc.url} onChange={(e) => setSocials(socials.map((x, idx) => idx === i ? { ...x, url: e.target.value } : x))} className="input text-xs text-start" placeholder="https://instagram.com/royalcoffee" /></Field>
                <label className="flex items-center gap-1.5 text-[11px] text-muted pb-3"><input type="checkbox" className="accent-[var(--amber)]" checked={sc.isActive} onChange={(e) => setSocials(socials.map((x, idx) => idx === i ? { ...x, isActive: e.target.checked } : x))} />فعال</label>
                <button type="button" onClick={() => setSocials(socials.filter((_, idx) => idx !== i))} className="w-9 h-9 mb-0.5 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300" title="حذف"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
          <SaveBtn k="socials" onClick={() => putCms({ type: "socials", items: socials }, "socials", "شبکه‌های اجتماعی ذخیره شدند.")} />
        </div>
      )}
    </div>
  );
}

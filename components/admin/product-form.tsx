"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowRight, ImagePlus, Loader2, Plus, Save, Trash2, Upload } from "lucide-react";
import { useToast } from "@/components/providers";
import { slugify } from "@/lib/utils";

export type ProductFormData = {
  nameFa: string; nameEn: string; slug: string; descriptionFa: string; descriptionEn: string;
  price: number; discountPrice: number | null; sku: string; stock: number; lowStockThreshold: number;
  isFeatured: boolean; isPublished: boolean; tags: string; prepTimeMinutes: number; categoryId: string;
  images: { url: string; altFa: string; altEn: string }[];
  variants: { labelFa: string; labelEn: string; priceDelta: number; isDefault: boolean }[];
  options: { nameFa: string; nameEn: string; type: "SINGLE" | "MULTIPLE"; required: boolean; maxSelect: number; choices: { id: string; labelFa: string; labelEn: string; priceDelta: number }[] }[];
};

export const emptyProduct: ProductFormData = {
  nameFa: "", nameEn: "", slug: "", descriptionFa: "", descriptionEn: "", price: 0, discountPrice: null, sku: "", stock: 0, lowStockThreshold: 5,
  isFeatured: false, isPublished: true, tags: "", prepTimeMinutes: 5, categoryId: "",
  images: [], variants: [], options: [],
};

function rid() { return Math.random().toString(36).slice(2, 10); }

export function ProductForm({ categories, initial, productId }: { categories: { id: string; nameFa: string }[]; initial?: ProductFormData; productId?: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [f, setF] = useState<ProductFormData>(initial ?? { ...emptyProduct, categoryId: categories[0]?.id ?? "" });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<number | null>(null);
  const [error, setError] = useState("");
  const fileRefs = useRef<(HTMLInputElement | null)[]>([]);
  const set = <K extends keyof ProductFormData>(k: K, v: ProductFormData[K]) => setF((p) => ({ ...p, [k]: v }));

  async function uploadImage(file: File, index: number) {
    setUploading(index);
    try {
      const fd = new FormData(); fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "بارگذاری تصویر انجام نشد.");
      const url = data.url || data.secureUrl;
      if (!url) throw new Error("آدرس تصویر دریافت نشد.");
      setF((p) => ({ ...p, images: p.images.map((img, i) => (i === index ? { ...img, url } : img)) }));
      toast("تصویر با موفقیت بارگذاری شد.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "بارگذاری تصویر انجام نشد.", "error");
    } finally {
      setUploading(null);
    }
  }

  function updateVariant(i: number, patch: Partial<ProductFormData["variants"][number]>) { set("variants", f.variants.map((v, idx) => (idx === i ? { ...v, ...patch } : patch.isDefault ? { ...v, isDefault: false } : v))); }
  function updateOption(i: number, patch: Partial<ProductFormData["options"][number]>) { set("options", f.options.map((o, idx) => (idx === i ? { ...o, ...patch } : o))); }
  function updateChoice(oi: number, ci: number, patch: Partial<ProductFormData["options"][number]["choices"][number]>) { updateOption(oi, { choices: f.options[oi].choices.map((c, idx) => (idx === ci ? { ...c, ...patch } : c)) }); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (f.images.length === 0 || !f.images[0]?.url) { setError("حداقل یک تصویر برای محصول اضافه کنید."); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setBusy(true);
    const payload = {
      ...(productId ? { id: productId } : {}),
      nameFa: f.nameFa.trim(), nameEn: f.nameEn.trim(), slug: (f.slug || slugify(f.nameEn)).trim(),
      descriptionFa: f.descriptionFa.trim(), descriptionEn: f.descriptionEn.trim(),
      price: Number(f.price), discountPrice: f.discountPrice === null || (f.discountPrice as unknown) === "" ? null : Number(f.discountPrice),
      sku: f.sku.trim(), stock: Number(f.stock), lowStockThreshold: Number(f.lowStockThreshold), isFeatured: f.isFeatured, isPublished: f.isPublished,
      tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 20), prepTimeMinutes: Number(f.prepTimeMinutes), categoryId: f.categoryId,
      images: f.images.filter((i) => i.url.trim()).map((i) => ({ url: i.url.trim(), altFa: i.altFa.trim() || null, altEn: i.altEn.trim() || null })),
      variants: f.variants.filter((v) => v.labelFa.trim() && v.labelEn.trim()).map((v) => ({ labelFa: v.labelFa.trim(), labelEn: v.labelEn.trim(), priceDelta: Number(v.priceDelta) || 0, isDefault: v.isDefault })),
      options: f.options.map((o) => ({ nameFa: o.nameFa.trim(), nameEn: o.nameEn.trim(), type: o.type, required: o.required, maxSelect: o.type === "SINGLE" ? 1 : Math.max(1, Number(o.maxSelect) || 1), choices: o.choices.map((c) => ({ id: c.id, labelFa: c.labelFa.trim(), labelEn: c.labelEn.trim(), priceDelta: Number(c.priceDelta) || 0 })) })),
    };
    try {
      const res = await fetch("/api/admin/products", { method: productId ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ذخیره محصول انجام نشد.");
      toast(productId ? "تغییرات محصول ذخیره شد." : "محصول جدید ساخته شد.");
      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ذخیره محصول انجام نشد.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/products" className="btn-ghost text-xs px-2"><ArrowRight className="w-4 h-4" />بازگشت به محصولات</Link>
        <div className="flex items-center gap-2"><Link href="/admin/products" className="btn-outline text-sm py-2.5">انصراف</Link><button type="submit" disabled={busy} className="btn-primary text-sm py-2.5 px-6">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}{busy ? "در حال ذخیره..." : "ذخیره محصول"}</button></div>
      </div>
      {error && <div role="alert" className="rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-xs leading-6 text-red-200">{error}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 items-start">
        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-white/[0.025] p-5 space-y-4">
            <h3 className="font-extrabold text-sm">اطلاعات اصلی</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><label className="label">نام فارسی *</label><input required value={f.nameFa} onChange={(e) => set("nameFa", e.target.value)} className="input" /></div>
              <div><label className="label">نام انگلیسی *</label><input required dir="ltr" value={f.nameEn} onChange={(e) => { const v = e.target.value; setF((p) => ({ ...p, nameEn: v, slug: p.slug && !productId ? p.slug : slugify(v) })); }} className="input text-start" /></div>
              <div><label className="label">نامک (Slug) *</label><input required dir="ltr" value={f.slug} onChange={(e) => set("slug", e.target.value)} className="input text-start" placeholder="iced-latte" /></div>
              <div><label className="label">دسته‌بندی *</label><select required value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)} className="input">{categories.map((c) => <option key={c.id} value={c.id}>{c.nameFa}</option>)}</select></div>
            </div>
            <div><label className="label">توضیح فارسی *</label><textarea required rows={4} value={f.descriptionFa} onChange={(e) => set("descriptionFa", e.target.value)} className="input resize-y" /></div>
            <div><label className="label">توضیح انگلیسی *</label><textarea required rows={4} dir="ltr" value={f.descriptionEn} onChange={(e) => set("descriptionEn", e.target.value)} className="input text-start resize-y" /></div>
            <div><label className="label">برچسب‌ها (با کاما جدا کنید)</label><input value={f.tags} onChange={(e) => set("tags", e.target.value)} className="input" placeholder="پرفروش, سرد, پیشنهاد ویژه" /></div>
          </section>

          <section className="rounded-2xl border border-line bg-white/[0.025] p-5">
            <div className="flex items-center justify-between mb-4"><div><h3 className="font-extrabold text-sm">تصاویر محصول</h3><p className="text-[11px] text-muted mt-1">تصویر اول به عنوان تصویر اصلی نمایش داده می‌شود. (JPEG، PNG، WebP یا AVIF تا ۵ مگابایت)</p></div><button type="button" onClick={() => set("images", [...f.images, { url: "", altFa: "", altEn: "" }])} className="btn-outline text-xs px-3 py-2"><ImagePlus className="w-4 h-4" />افزودن تصویر</button></div>
            {f.images.length === 0 && <div className="rounded-xl border border-dashed border-line py-10 text-center text-xs text-muted">هنوز تصویری اضافه نشده است. حداقل یک تصویر لازم است.</div>}
            <div className="space-y-3">
              {f.images.map((img, i) => (
                <div key={i} className="rounded-xl border border-line bg-black/20 p-3.5 space-y-3">
                  <div className="flex flex-wrap gap-3 items-center">
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-line bg-black/30 shrink-0 grid place-items-center">
                      {img.url ? <Image src={img.url} alt={img.altFa || f.nameFa || "product"} fill sizes="80px" className="object-cover" unoptimized /> : <ImagePlus className="w-5 h-5 text-muted/50" />}
                      {i === 0 && <span className="absolute top-1 start-1 rounded bg-amber text-espresso text-[9px] font-black px-1.5 py-0.5">اصلی</span>}
                    </div>
                    <div className="flex-1 min-w-[200px]"><label className="label text-[11.5px]">آدرس تصویر *</label><input required value={img.url} onChange={(e) => set("images", f.images.map((x, idx) => (idx === i ? { ...x, url: e.target.value } : x)))} className="input text-start text-xs" dir="ltr" placeholder="https://... یا /images/..." /></div>
                    <input ref={(el) => { fileRefs.current[i] = el; }} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) uploadImage(file, i); e.target.value = ""; }} />
                    <button type="button" disabled={uploading !== null} onClick={() => fileRefs.current[i]?.click()} className="btn-outline text-xs px-3 py-2.5 self-end">{uploading === i ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}{uploading === i ? "در حال بارگذاری" : "بارگذاری فایل"}</button>
                    <button type="button" onClick={() => set("images", f.images.filter((_, idx) => idx !== i))} className="w-9 h-9 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300 hover:border-red-400/40 self-end" title="حذف تصویر"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div><label className="label text-[11.5px]">متن جایگزین فارسی (alt)</label><input value={img.altFa} onChange={(e) => set("images", f.images.map((x, idx) => (idx === i ? { ...x, altFa: e.target.value } : x)))} className="input text-xs" /></div>
                    <div><label className="label text-[11.5px]">متن جایگزین انگلیسی (alt)</label><input dir="ltr" value={img.altEn} onChange={(e) => set("images", f.images.map((x, idx) => (idx === i ? { ...x, altEn: e.target.value } : x)))} className="input text-start text-xs" /></div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white/[0.025] p-5">
            <div className="flex items-center justify-between mb-4"><div><h3 className="font-extrabold text-sm">اندازه‌ها / نسخه‌ها (اختیاری)</h3><p className="text-[11px] text-muted mt-1">مثلاً «کوچک / متوسط / بزرگ» با اختلاف قیمت. در صورت خالی بودن، محصول بدون انتخاب اندازه فروخته می‌شود.</p></div><button type="button" onClick={() => set("variants", [...f.variants, { labelFa: "", labelEn: "", priceDelta: 0, isDefault: f.variants.length === 0 }])} className="btn-outline text-xs px-3 py-2"><Plus className="w-4 h-4" />افزودن اندازه</button></div>
            {f.variants.length === 0 ? <p className="text-[11.5px] text-muted">اندازه‌ای تعریف نشده است.</p> : (
              <div className="space-y-2.5">
                {f.variants.map((v, i) => (
                  <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto_auto] gap-2.5 items-end rounded-xl border border-line bg-black/20 p-3">
                    <div><label className="label text-[11px]">عنوان فارسی</label><input value={v.labelFa} onChange={(e) => updateVariant(i, { labelFa: e.target.value })} className="input text-xs" placeholder="بزرگ" /></div>
                    <div><label className="label text-[11px]">عنوان انگلیسی</label><input dir="ltr" value={v.labelEn} onChange={(e) => updateVariant(i, { labelEn: e.target.value })} className="input text-start text-xs" placeholder="Large" /></div>
                    <div><label className="label text-[11px]">اختلاف قیمت (تومان)</label><input type="number" min={0} step={1000} value={v.priceDelta} onChange={(e) => updateVariant(i, { priceDelta: Number(e.target.value) })} className="input text-xs text-start" dir="ltr" /></div>
                    <label className="flex items-center gap-1.5 text-[11px] text-muted pb-3"><input type="checkbox" className="accent-[var(--amber)]" checked={v.isDefault} onChange={(e) => updateVariant(i, { isDefault: e.target.checked })} />پیش‌فرض</label>
                    <button type="button" onClick={() => set("variants", f.variants.filter((_, idx) => idx !== i))} className="w-9 h-9 mb-0.5 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300" title="حذف"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-white/[0.025] p-5">
            <div className="flex items-center justify-between mb-4"><div><h3 className="font-extrabold text-sm">گروه‌های گزینه‌ها (اختیاری)</h3><p className="text-[11px] text-muted mt-1">مثلاً «شیر» (تک‌انتخابی) یا «افزودنی‌ها» (چندانتخابی) با افزایش قیمت هر گزینه.</p></div><button type="button" onClick={() => set("options", [...f.options, { nameFa: "", nameEn: "", type: "SINGLE", required: false, maxSelect: 1, choices: [{ id: rid(), labelFa: "", labelEn: "", priceDelta: 0 }] }])} className="btn-outline text-xs px-3 py-2"><Plus className="w-4 h-4" />افزودن گروه</button></div>
            {f.options.length === 0 ? <p className="text-[11.5px] text-muted">گروه گزینه‌ای تعریف نشده است.</p> : (
              <div className="space-y-4">
                {f.options.map((o, oi) => (
                  <div key={oi} className="rounded-xl border border-line bg-black/20 p-4 space-y-3">
                    <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                      <div><label className="label text-[11px]">نام گروه (فارسی)</label><input value={o.nameFa} onChange={(e) => updateOption(oi, { nameFa: e.target.value })} className="input text-xs" placeholder="شیر" /></div>
                      <div><label className="label text-[11px]">نام گروه (انگلیسی)</label><input dir="ltr" value={o.nameEn} onChange={(e) => updateOption(oi, { nameEn: e.target.value })} className="input text-start text-xs" placeholder="Milk" /></div>
                      <div><label className="label text-[11px]">نوع انتخاب</label><select value={o.type} onChange={(e) => updateOption(oi, { type: e.target.value as "SINGLE" | "MULTIPLE", maxSelect: e.target.value === "SINGLE" ? 1 : Math.max(2, o.maxSelect) })} className="input text-xs"><option value="SINGLE">تک‌انتخابی</option><option value="MULTIPLE">چندانتخابی</option></select></div>
                      <div><label className="label text-[11px]">حداکثر انتخاب</label><input type="number" min={1} max={10} disabled={o.type === "SINGLE"} value={o.type === "SINGLE" ? 1 : o.maxSelect} onChange={(e) => updateOption(oi, { maxSelect: Number(e.target.value) })} className="input text-xs text-start disabled:opacity-50" dir="ltr" /></div>
                      <button type="button" onClick={() => set("options", f.options.filter((_, idx) => idx !== oi))} className="btn-ghost text-xs text-red-300 py-2.5"><Trash2 className="w-4 h-4" />حذف گروه</button>
                    </div>
                    <label className="flex items-center gap-2 text-[12px] text-muted"><input type="checkbox" className="accent-[var(--amber)]" checked={o.required} onChange={(e) => updateOption(oi, { required: e.target.checked })} />انتخاب این گروه الزامی است</label>
                    <div className="space-y-2">
                      {o.choices.map((c, ci) => (
                        <div key={c.id} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto] gap-2.5 items-end">
                          <div><label className="label text-[10.5px]">عنوان گزینه (فارسی)</label><input value={c.labelFa} onChange={(e) => updateChoice(oi, ci, { labelFa: e.target.value })} className="input text-xs" placeholder="شیر بادام" /></div>
                          <div><label className="label text-[10.5px]">عنوان گزینه (انگلیسی)</label><input dir="ltr" value={c.labelEn} onChange={(e) => updateChoice(oi, ci, { labelEn: e.target.value })} className="input text-start text-xs" placeholder="Almond milk" /></div>
                          <div><label className="label text-[10.5px]">افزایش قیمت (تومان)</label><input type="number" min={0} step={1000} value={c.priceDelta} onChange={(e) => updateChoice(oi, ci, { priceDelta: Number(e.target.value) })} className="input text-xs text-start" dir="ltr" /></div>
                          <button type="button" disabled={o.choices.length <= 1} onClick={() => updateOption(oi, { choices: o.choices.filter((_, idx) => idx !== ci) })} className="w-9 h-9 mb-0.5 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300 disabled:opacity-30" title="حذف گزینه"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      ))}
                      <button type="button" onClick={() => updateOption(oi, { choices: [...o.choices, { id: rid(), labelFa: "", labelEn: "", priceDelta: 0 }] })} className="text-xs text-amber hover:underline inline-flex items-center gap-1 mt-1"><Plus className="w-3.5 h-3.5" />افزودن گزینه</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-5 xl:sticky xl:top-[84px]">
          <section className="rounded-2xl border border-line bg-white/[0.025] p-5 space-y-4">
            <h3 className="font-extrabold text-sm">قیمت و موجودی</h3>
            <div><label className="label">قیمت اصلی (تومان) *</label><input type="number" required min={0} step={1000} value={f.price} onChange={(e) => set("price", Number(e.target.value))} className="input text-start" dir="ltr" /></div>
            <div><label className="label">قیمت با تخفیف (تومان)</label><input type="number" min={0} step={1000} value={f.discountPrice ?? ""} onChange={(e) => set("discountPrice", e.target.value === "" ? null : Number(e.target.value))} className="input text-start" dir="ltr" placeholder="خالی = بدون تخفیف" /><p className="text-[10.5px] text-muted mt-1.5">در صورت وارد کردن، باید کمتر از قیمت اصلی باشد.</p></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">موجودی</label><input type="number" min={0} required value={f.stock} onChange={(e) => set("stock", Number(e.target.value))} className="input text-start" dir="ltr" /></div>
              <div><label className="label">آستانه هشدار</label><input type="number" min={0} required value={f.lowStockThreshold} onChange={(e) => set("lowStockThreshold", Number(e.target.value))} className="input text-start" dir="ltr" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">کد SKU *</label><input required dir="ltr" value={f.sku} onChange={(e) => set("sku", e.target.value)} className="input text-start" placeholder="RC-001" /></div>
              <div><label className="label">زمان آماده‌سازی (دقیقه)</label><input type="number" min={1} max={240} required value={f.prepTimeMinutes} onChange={(e) => set("prepTimeMinutes", Number(e.target.value))} className="input text-start" dir="ltr" /></div>
            </div>
          </section>
          <section className="rounded-2xl border border-line bg-white/[0.025] p-5 space-y-3">
            <h3 className="font-extrabold text-sm">وضعیت نمایش</h3>
            <label className="flex items-start gap-2.5 text-[12.5px] cursor-pointer"><input type="checkbox" className="mt-0.5 accent-[var(--amber)]" checked={f.isPublished} onChange={(e) => set("isPublished", e.target.checked)} /><span><span className="font-bold block">منتشرشده در سایت</span><span className="text-[11px] text-muted">در صورت غیرفعال بودن، محصول در منو نمایش داده نمی‌شود.</span></span></label>
            <label className="flex items-start gap-2.5 text-[12.5px] cursor-pointer"><input type="checkbox" className="mt-0.5 accent-[var(--amber)]" checked={f.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} /><span><span className="font-bold block">محصول ویژه</span><span className="text-[11px] text-muted">در بخش پرفروش‌ترین‌های صفحه اصلی نمایش داده می‌شود.</span></span></label>
          </section>
          <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}{busy ? "در حال ذخیره..." : "ذخیره محصول"}</button>
        </div>
      </div>
    </form>
  );
}

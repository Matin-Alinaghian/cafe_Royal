"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { useToast } from "@/components/providers";
import { AdminCard, AdminEmpty } from "@/components/admin/admin-shell";

type Cat = { id: string; slug: string; nameFa: string; nameEn: string; descriptionFa: string; descriptionEn: string; icon: string; sortOrder: number; isActive: boolean; productCount: number };
const blank = { nameFa: "", nameEn: "", slug: "", descriptionFa: "", descriptionEn: "", icon: "coffee", sortOrder: 0, isActive: true };

export function CategoriesClient({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState<(typeof blank & { id?: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form || busy) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/admin/categories", { method: form.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, slug: form.slug.trim(), sortOrder: Number(form.sortOrder) || 0 }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ذخیره دسته‌بندی انجام نشد.");
      toast(form.id ? "دسته‌بندی ویرایش شد." : "دسته‌بندی جدید ساخته شد.");
      setForm(null); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "ذخیره دسته‌بندی انجام نشد."); } finally { setBusy(false); }
  }
  async function remove(c: Cat) {
    if (!window.confirm(`دسته‌بندی «${c.nameFa}» حذف شود؟`)) return;
    try {
      const res = await fetch("/api/admin/categories", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: c.id }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حذف انجام نشد.");
      toast("دسته‌بندی حذف شد."); router.refresh();
    } catch (err) { toast(err instanceof Error ? err.message : "حذف انجام نشد.", "error"); }
  }

  return (
    <div className="space-y-5">
      {!form && <div><button onClick={() => { setError(""); setForm({ ...blank, sortOrder: categories.length + 1 }); }} className="btn-primary text-xs px-4 py-2.5"><Plus className="w-4 h-4" />دسته‌بندی جدید</button></div>}
      {form && (
        <form onSubmit={save} className="rounded-2xl border border-amber/25 bg-amber/[0.04] p-5 space-y-4">
          <div className="flex items-center justify-between"><h3 className="font-extrabold text-sm">{form.id ? "ویرایش دسته‌بندی" : "افزودن دسته‌بندی جدید"}</h3><button type="button" onClick={() => setForm(null)} aria-label="بستن"><X className="w-4 h-4 text-muted" /></button></div>
          {error && <div className="rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-2.5 text-xs text-red-200">{error}</div>}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div><label className="label">نام فارسی *</label><input required value={form.nameFa} onChange={(e) => setForm({ ...form, nameFa: e.target.value })} className="input" /></div>
            <div><label className="label">نام انگلیسی *</label><input required dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} className="input text-start" /></div>
            <div><label className="label">نامک (Slug) *</label><input required dir="ltr" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="input text-start" placeholder="hot-coffee" /></div>
            <div><label className="label">آیکون</label><input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="input text-start" dir="ltr" placeholder="coffee" /><p className="text-[10.5px] text-muted mt-1">مقادیر مجاز: coffee, cup, cake, juice, food, bean</p></div>
            <div><label className="label">ترتیب نمایش</label><input type="number" min={0} max={999} value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} className="input text-start" dir="ltr" /></div>
            <label className="flex items-center gap-2 text-xs text-muted pt-6"><input type="checkbox" className="accent-[var(--amber)]" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />فعال و قابل نمایش در منو</label>
            <div><label className="label">توضیح فارسی</label><input value={form.descriptionFa} onChange={(e) => setForm({ ...form, descriptionFa: e.target.value })} className="input" /></div>
            <div><label className="label">توضیح انگلیسی</label><input dir="ltr" value={form.descriptionEn} onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })} className="input text-start" /></div>
          </div>
          <div className="flex gap-2"><button type="submit" disabled={busy} className="btn-primary text-sm py-2.5 px-6">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}{busy ? "در حال ذخیره..." : "ذخیره"}</button><button type="button" onClick={() => setForm(null)} className="btn-outline text-sm py-2.5">انصراف</button></div>
        </form>
      )}
      <AdminCard className="overflow-hidden">
        {categories.length === 0 ? <AdminEmpty title="دسته‌بندی‌ای وجود ندارد" /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>نام</th><th>نامک</th><th>آیکون</th><th>ترتیب</th><th>تعداد محصول</th><th>وضعیت</th><th className="text-end">عملیات</th></tr></thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td><p className="font-bold">{c.nameFa}</p><p className="text-[10.5px] text-muted mt-0.5" dir="ltr">{c.nameEn}</p></td>
                    <td dir="ltr" className="text-start text-[11.5px] text-muted">{c.slug}</td>
                    <td dir="ltr" className="text-start text-[11.5px]">{c.icon}</td>
                    <td>{c.sortOrder.toLocaleString("fa-IR")}</td>
                    <td>{c.productCount.toLocaleString("fa-IR")}</td>
                    <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${c.isActive ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : "border-white/10 bg-white/5 text-muted"}`}>{c.isActive ? "فعال" : "غیرفعال"}</span></td>
                    <td><div className="flex justify-end gap-1.5">
                      <button onClick={() => { setError(""); setForm({ id: c.id, nameFa: c.nameFa, nameEn: c.nameEn, slug: c.slug, descriptionFa: c.descriptionFa, descriptionEn: c.descriptionEn, icon: c.icon, sortOrder: c.sortOrder, isActive: c.isActive }); window.scrollTo({ top: 0, behavior: "smooth" }); }} title="ویرایش" className="w-8 h-8 rounded-lg border border-line grid place-items-center text-muted hover:text-amber hover:border-amber/40"><Pencil className="w-3.5 h-3.5" /></button>
                      <button onClick={() => remove(c)} title="حذف" className="w-8 h-8 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300 hover:border-red-400/40"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}

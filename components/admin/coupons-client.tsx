"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { useToast } from "@/components/providers";
import { AdminCard, AdminEmpty } from "@/components/admin/admin-shell";
import { formatDate, formatPrice } from "@/lib/utils";

export type CouponRow = { id: string; code: string; descriptionFa: string; descriptionEn: string; type: "PERCENTAGE" | "FIXED"; value: number; minOrder: number; maxDiscount: number | null; usageLimit: number | null; perUserLimit: number; usedCount: number; startsAt: string | null; expiresAt: string | null; isActive: boolean };
type FormState = { id?: string; code: string; descriptionFa: string; descriptionEn: string; type: "PERCENTAGE" | "FIXED"; value: number; minOrder: number; maxDiscount: string; usageLimit: string; perUserLimit: number; startsAt: string; expiresAt: string; isActive: boolean };
const blank: FormState = { code: "", descriptionFa: "", descriptionEn: "", type: "PERCENTAGE", value: 10, minOrder: 0, maxDiscount: "", usageLimit: "", perUserLimit: 1, startsAt: "", expiresAt: "", isActive: true };
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

export function CouponsClient({ coupons }: { coupons: CouponRow[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form || busy) return;
    setBusy(true); setError("");
    try {
      const payload = {
        ...(form.id ? { id: form.id } : {}), code: form.code.trim(), descriptionFa: form.descriptionFa.trim() || null, descriptionEn: form.descriptionEn.trim() || null,
        type: form.type, value: Number(form.value), minOrder: Number(form.minOrder) || 0,
        maxDiscount: form.maxDiscount === "" ? null : Number(form.maxDiscount), usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
        perUserLimit: Number(form.perUserLimit) || 1, startsAt: form.startsAt || null, expiresAt: form.expiresAt || null, isActive: form.isActive,
      };
      const res = await fetch("/api/admin/coupons", { method: form.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ذخیره کد تخفیف انجام نشد.");
      toast(form.id ? "کد تخفیف ویرایش شد." : "کد تخفیف جدید ساخته شد.");
      setForm(null); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "ذخیره کد تخفیف انجام نشد."); } finally { setBusy(false); }
  }
  async function remove(c: CouponRow) {
    if (!window.confirm(`کد تخفیف «${c.code}» حذف شود؟ سفارش‌های قبلی تحت تأثیر قرار نمی‌گیرند.`)) return;
    try {
      const res = await fetch("/api/admin/coupons", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: c.id }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حذف کد تخفیف انجام نشد.");
      toast("کد تخفیف حذف شد."); router.refresh();
    } catch (err) { toast(err instanceof Error ? err.message : "حذف کد تخفیف انجام نشد.", "error"); }
  }

  return (
    <div className="space-y-5">
      {!form && <div><button onClick={() => { setError(""); setForm({ ...blank }); }} className="btn-primary text-xs px-4 py-2.5"><Plus className="w-4 h-4" />کد تخفیف جدید</button></div>}
      {form && (
        <form onSubmit={save} className="rounded-2xl border border-amber/25 bg-amber/[0.04] p-5 space-y-4">
          <div className="flex items-center justify-between"><h3 className="font-extrabold text-sm">{form.id ? `ویرایش کد ${form.code}` : "ایجاد کد تخفیف جدید"}</h3><button type="button" onClick={() => setForm(null)} aria-label="بستن"><X className="w-4 h-4 text-muted" /></button></div>
          {error && <div className="rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-2.5 text-xs text-red-200">{error}</div>}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div><label className="label">کد تخفیف *</label><input required dir="ltr" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="input text-start font-bold uppercase" placeholder="SUMMER20" /></div>
            <div><label className="label">نوع تخفیف *</label><select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as "PERCENTAGE" | "FIXED" })} className="input"><option value="PERCENTAGE">درصدی (٪)</option><option value="FIXED">مبلغ ثابت (تومان)</option></select></div>
            <div><label className="label">{form.type === "PERCENTAGE" ? "درصد تخفیف *" : "مبلغ تخفیف (تومان) *"}</label><input type="number" required min={1} max={form.type === "PERCENTAGE" ? 100 : 100000000} value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} className="input text-start" dir="ltr" /></div>
            <div><label className="label">حداقل مبلغ سفارش (تومان)</label><input type="number" min={0} value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: Number(e.target.value) })} className="input text-start" dir="ltr" /></div>
            <div><label className="label">سقف تخفیف (تومان)</label><input type="number" min={0} value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} className="input text-start" dir="ltr" placeholder="خالی = بدون سقف" /></div>
            <div><label className="label">سقف تعداد استفاده کل</label><input type="number" min={1} value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} className="input text-start" dir="ltr" placeholder="خالی = نامحدود" /></div>
            <div><label className="label">سقف استفاده هر کاربر</label><input type="number" min={1} max={1000} value={form.perUserLimit} onChange={(e) => setForm({ ...form, perUserLimit: Number(e.target.value) })} className="input text-start" dir="ltr" /></div>
            <div><label className="label">تاریخ شروع</label><input type="date" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} className="input text-start" dir="ltr" /></div>
            <div><label className="label">تاریخ انقضا</label><input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className="input text-start" dir="ltr" /></div>
            <div><label className="label">توضیح فارسی</label><input value={form.descriptionFa} onChange={(e) => setForm({ ...form, descriptionFa: e.target.value })} className="input" /></div>
            <div><label className="label">توضیح انگلیسی</label><input dir="ltr" value={form.descriptionEn} onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })} className="input text-start" /></div>
            <label className="flex items-center gap-2 text-xs text-muted pt-6"><input type="checkbox" className="accent-[var(--amber)]" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />فعال</label>
          </div>
          <div className="flex gap-2"><button type="submit" disabled={busy} className="btn-primary text-sm py-2.5 px-6">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}{busy ? "در حال ذخیره..." : "ذخیره کد تخفیف"}</button><button type="button" onClick={() => setForm(null)} className="btn-outline text-sm py-2.5">انصراف</button></div>
        </form>
      )}
      <AdminCard className="overflow-hidden">
        {coupons.length === 0 ? <AdminEmpty title="کد تخفیفی ثبت نشده است" /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>کد</th><th>تخفیف</th><th>حداقل سفارش</th><th>استفاده</th><th>اعتبار زمانی</th><th>وضعیت</th><th className="text-end">عملیات</th></tr></thead>
              <tbody>
                {coupons.map((c) => {
                  const expired = c.expiresAt && new Date(c.expiresAt).getTime() < Date.now();
                  const exhausted = c.usageLimit !== null && c.usedCount >= c.usageLimit;
                  return (
                    <tr key={c.id}>
                      <td><p className="font-black text-amber" dir="ltr">{c.code}</p>{c.descriptionFa && <p className="text-[10.5px] text-muted mt-0.5">{c.descriptionFa}</p>}</td>
                      <td className="font-bold whitespace-nowrap">{c.type === "PERCENTAGE" ? `${c.value.toLocaleString("fa-IR")}٪` : formatPrice(c.value, "fa")}{c.maxDiscount ? <span className="block text-[10px] text-muted font-normal">سقف {formatPrice(c.maxDiscount, "fa")}</span> : null}</td>
                      <td className="whitespace-nowrap">{c.minOrder ? formatPrice(c.minOrder, "fa") : "—"}</td>
                      <td className="whitespace-nowrap">{c.usedCount.toLocaleString("fa-IR")} / {c.usageLimit !== null ? c.usageLimit.toLocaleString("fa-IR") : "∞"}<span className="block text-[10px] text-muted">هر کاربر: {c.perUserLimit.toLocaleString("fa-IR")}</span></td>
                      <td className="text-[11px] text-muted whitespace-nowrap">{c.startsAt ? `از ${formatDate(c.startsAt, "fa")}` : "از ابتدا"}<br />{c.expiresAt ? `تا ${formatDate(c.expiresAt, "fa")}` : "بدون انقضا"}</td>
                      <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${!c.isActive || expired || exhausted ? "border-white/10 bg-white/5 text-muted" : "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"}`}>{!c.isActive ? "غیرفعال" : expired ? "منقضی" : exhausted ? "مصرف‌شده" : "فعال"}</span></td>
                      <td><div className="flex justify-end gap-1.5">
                        <button onClick={() => { setError(""); setForm({ id: c.id, code: c.code, descriptionFa: c.descriptionFa, descriptionEn: c.descriptionEn, type: c.type, value: c.value, minOrder: c.minOrder, maxDiscount: c.maxDiscount === null ? "" : String(c.maxDiscount), usageLimit: c.usageLimit === null ? "" : String(c.usageLimit), perUserLimit: c.perUserLimit, startsAt: day(c.startsAt), expiresAt: day(c.expiresAt), isActive: c.isActive }); window.scrollTo({ top: 0, behavior: "smooth" }); }} title="ویرایش" className="w-8 h-8 rounded-lg border border-line grid place-items-center text-muted hover:text-amber"><Pencil className="w-3.5 h-3.5" /></button>
                        <button onClick={() => remove(c)} title="حذف" className="w-8 h-8 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Gift, Loader2, Plus, Power, Save, X } from "lucide-react";
import { useToast } from "@/components/providers";
import { AdminCard, AdminEmpty } from "@/components/admin/admin-shell";
import { formatDate, formatPrice } from "@/lib/utils";

export type GiftCardRow = { id: string; code: string; initialBalance: number; balance: number; isActive: boolean; expiresAt: string | null; recipientEmail: string | null; senderName: string | null; message: string | null; createdAt: string };
type FormState = { initialBalance: number; code: string; isActive: boolean; expiresAt: string; recipientEmail: string; senderName: string; message: string };

export function GiftCardsClient({ cards }: { cards: GiftCardRow[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState<FormState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [balanceEdit, setBalanceEdit] = useState<{ id: string; value: string } | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!form || busy) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/admin/gift-cards", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: form.code.trim() || undefined, initialBalance: Number(form.initialBalance), isActive: form.isActive, expiresAt: form.expiresAt || null, recipientEmail: form.recipientEmail.trim() || null, senderName: form.senderName.trim() || null, message: form.message.trim() || null }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "صدور کارت هدیه انجام نشد.");
      toast(`کارت هدیه با کد ${data.giftCard?.code ?? ""} صادر شد.`);
      setForm(null); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "صدور کارت هدیه انجام نشد."); } finally { setBusy(false); }
  }
  async function patch(id: string, body: Record<string, unknown>, msg: string) {
    try {
      const res = await fetch("/api/admin/gift-cards", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...body }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "به‌روزرسانی کارت هدیه انجام نشد.");
      toast(msg); setBalanceEdit(null); router.refresh();
    } catch (err) { toast(err instanceof Error ? err.message : "به‌روزرسانی کارت هدیه انجام نشد.", "error"); }
  }

  return (
    <div className="space-y-5">
      {!form && <div><button onClick={() => { setError(""); setForm({ initialBalance: 200000, code: "", isActive: true, expiresAt: "", recipientEmail: "", senderName: "", message: "" }); }} className="btn-primary text-xs px-4 py-2.5"><Plus className="w-4 h-4" />صدور کارت هدیه جدید</button></div>}
      {form && (
        <form onSubmit={create} className="rounded-2xl border border-amber/25 bg-amber/[0.04] p-5 space-y-4">
          <div className="flex items-center justify-between"><h3 className="font-extrabold text-sm flex items-center gap-2"><Gift className="w-4 h-4 text-amber" />صدور کارت هدیه جدید</h3><button type="button" onClick={() => setForm(null)} aria-label="بستن"><X className="w-4 h-4 text-muted" /></button></div>
          {error && <div className="rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-2.5 text-xs text-red-200">{error}</div>}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div><label className="label">مبلغ کارت هدیه (تومان) *</label><input type="number" required min={1000} step={10000} value={form.initialBalance} onChange={(e) => setForm({ ...form, initialBalance: Number(e.target.value) })} className="input text-start" dir="ltr" /></div>
            <div><label className="label">کد دلخواه (اختیاری)</label><input dir="ltr" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="input text-start" placeholder="خالی = تولید خودکار" /></div>
            <div><label className="label">تاریخ انقضا (اختیاری)</label><input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className="input text-start" dir="ltr" /></div>
            <div><label className="label">ایمیل دریافت‌کننده (اختیاری)</label><input type="email" dir="ltr" value={form.recipientEmail} onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })} className="input text-start" /></div>
            <div><label className="label">نام فرستنده (اختیاری)</label><input value={form.senderName} onChange={(e) => setForm({ ...form, senderName: e.target.value })} className="input" /></div>
            <div><label className="label">پیام تبریک (اختیاری)</label><input value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input" /></div>
          </div>
          <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" className="accent-[var(--amber)]" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />کارت فعال باشد</label>
          <div className="flex gap-2"><button type="submit" disabled={busy} className="btn-primary text-sm py-2.5 px-6">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gift className="w-4 h-4" />}{busy ? "در حال صدور..." : "صدور کارت هدیه"}</button><button type="button" onClick={() => setForm(null)} className="btn-outline text-sm py-2.5">انصراف</button></div>
          <p className="text-[11px] text-muted leading-6">کد کارت هدیه پس از صدور به مشتری داده می‌شود تا در مرحله پرداخت آن را وارد کند. در صورت خالی بودن کد، کدی مانند ROYAL-XXXX-XXXX به صورت خودکار ساخته می‌شود.</p>
        </form>
      )}
      <AdminCard className="overflow-hidden">
        {cards.length === 0 ? <AdminEmpty title="کارت هدیه‌ای صادر نشده است" /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>کد</th><th>مبلغ اولیه</th><th>موجودی فعلی</th><th>گیرنده / پیام</th><th>انقضا</th><th>وضعیت</th><th className="text-end">عملیات</th></tr></thead>
              <tbody>
                {cards.map((c) => {
                  const expired = c.expiresAt && new Date(c.expiresAt).getTime() < Date.now();
                  const editing = balanceEdit?.id === c.id;
                  return (
                    <tr key={c.id}>
                      <td><p className="font-black text-amber" dir="ltr">{c.code}</p><p className="text-[10px] text-muted mt-0.5">{formatDate(c.createdAt, "fa")}</p></td>
                      <td className="whitespace-nowrap">{formatPrice(c.initialBalance, "fa")}</td>
                      <td className="whitespace-nowrap">
                        {editing ? (
                          <div className="flex items-center gap-1.5"><input type="number" min={0} value={balanceEdit.value} onChange={(e) => setBalanceEdit({ id: c.id, value: e.target.value })} className="input !py-1.5 !px-2 text-xs w-28 text-start" dir="ltr" /><button onClick={() => patch(c.id, { balance: Number(balanceEdit.value) }, "موجودی کارت هدیه به‌روزرسانی شد.")} className="w-7 h-7 rounded-lg bg-amber/15 border border-amber/30 grid place-items-center text-amber" title="ذخیره"><Save className="w-3.5 h-3.5" /></button><button onClick={() => setBalanceEdit(null)} className="w-7 h-7 rounded-lg border border-line grid place-items-center text-muted" title="انصراف"><X className="w-3.5 h-3.5" /></button></div>
                        ) : (
                          <button onClick={() => setBalanceEdit({ id: c.id, value: String(c.balance) })} className="font-bold hover:text-amber transition" title="ویرایش موجودی">{formatPrice(c.balance, "fa")}</button>
                        )}
                        <span className="block text-[10px] text-muted mt-0.5">{Math.round((c.balance / Math.max(1, c.initialBalance)) * 100).toLocaleString("fa-IR")}٪ باقی‌مانده</span>
                      </td>
                      <td className="text-[11px] text-muted max-w-[220px]"><span className="block">{c.recipientEmail || c.senderName || "—"}</span>{c.message && <span className="block truncate mt-0.5" title={c.message}>«{c.message}»</span>}</td>
                      <td className="text-[11px] text-muted whitespace-nowrap">{c.expiresAt ? formatDate(c.expiresAt, "fa") : "بدون انقضا"}</td>
                      <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${!c.isActive || expired || c.balance <= 0 ? "border-white/10 bg-white/5 text-muted" : "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"}`}>{!c.isActive ? "غیرفعال" : expired ? "منقضی" : c.balance <= 0 ? "مصرف‌شده" : "فعال"}</span></td>
                      <td><div className="flex justify-end"><button onClick={() => patch(c.id, { isActive: !c.isActive }, c.isActive ? "کارت هدیه غیرفعال شد." : "کارت هدیه فعال شد.")} className={`btn-ghost text-[11.5px] px-3 py-1.5 ${c.isActive ? "text-red-300" : "text-emerald-300"}`}><Power className="w-3.5 h-3.5" />{c.isActive ? "غیرفعال‌سازی" : "فعال‌سازی"}</button></div></td>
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

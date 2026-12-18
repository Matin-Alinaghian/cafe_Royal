"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { useToast } from "@/components/providers";
import { AdminCard, AdminEmpty } from "@/components/admin/admin-shell";
import { JS_WEEKDAYS_FA } from "@/lib/constants";

type TableRow = { id: string; name: string; zone: string; capacity: number; isActive: boolean; bookings: number };
type SettingsData = { openTime: string; closeTime: string; slotIntervalMinutes: number; maxGuestsPerSlot: number; maxGuestsPerReservation: number; tableSelectionEnabled: boolean; advanceBookingDays: number; closedWeekdays: number[]; holidays: string[]; blockedDates: string[] };
const blankTable = { name: "", zone: "", capacity: 4, isActive: true };

export function TablesClient({ tables, settings }: { tables: TableRow[]; settings: SettingsData }) {
  const router = useRouter();
  const { toast } = useToast();
  const [s, setS] = useState<SettingsData>(settings);
  const [holidaysText, setHolidaysText] = useState(settings.holidays.join("\n"));
  const [blockedText, setBlockedText] = useState(settings.blockedDates.join("\n"));
  const [sBusy, setSBusy] = useState(false);
  const [sMsg, setSMsg] = useState("");
  const [form, setForm] = useState<(typeof blankTable & { id?: string }) | null>(null);
  const [tBusy, setTBusy] = useState(false);

  function toggleDay(d: number) { setS((p) => ({ ...p, closedWeekdays: p.closedWeekdays.includes(d) ? p.closedWeekdays.filter((x) => x !== d) : [...p.closedWeekdays, d].sort() })); }
  function parseDates(text: string) { return Array.from(new Set(text.split(/[\n,،\s]+/).map((x) => x.trim()).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)))); }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (sBusy) return;
    setSBusy(true); setSMsg("");
    try {
      const payload = { ...s, slotIntervalMinutes: Number(s.slotIntervalMinutes), maxGuestsPerSlot: Number(s.maxGuestsPerSlot), maxGuestsPerReservation: Number(s.maxGuestsPerReservation), advanceBookingDays: Number(s.advanceBookingDays), holidays: parseDates(holidaysText), blockedDates: parseDates(blockedText) };
      const res = await fetch("/api/admin/reservation-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ذخیره تنظیمات انجام نشد.");
      toast("تنظیمات رزرو ذخیره شد.");
      router.refresh();
    } catch (err) { setSMsg(err instanceof Error ? err.message : "ذخیره تنظیمات انجام نشد."); } finally { setSBusy(false); }
  }

  async function saveTable(e: React.FormEvent) {
    e.preventDefault();
    if (!form || tBusy) return;
    setTBusy(true);
    try {
      const res = await fetch("/api/admin/tables", { method: form.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, capacity: Number(form.capacity) || 1 }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ذخیره میز انجام نشد.");
      toast(form.id ? "میز ویرایش شد." : "میز جدید ثبت شد.");
      setForm(null); router.refresh();
    } catch (err) { toast(err instanceof Error ? err.message : "ذخیره میز انجام نشد.", "error"); } finally { setTBusy(false); }
  }
  async function removeTable(t: TableRow) {
    if (!window.confirm(`میز «${t.name}» حذف شود؟`)) return;
    try {
      const res = await fetch("/api/admin/tables", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: t.id }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حذف میز انجام نشد.");
      toast("میز حذف شد."); router.refresh();
    } catch (err) { toast(err instanceof Error ? err.message : "حذف میز انجام نشد.", "error"); }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={saveSettings} className="rounded-2xl border border-line bg-white/[0.025] p-5 md:p-6 space-y-5">
        <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-amber" /><h3 className="font-extrabold text-sm">ساعات کاری و قوانین رزرو</h3></div>
        {sMsg && <div className="rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-2.5 text-xs text-red-200">{sMsg}</div>}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div><label className="label text-[11.5px]">ساعت شروع (میلادی HH:MM)</label><input type="time" required value={s.openTime} onChange={(e) => setS({ ...s, openTime: e.target.value })} className="input text-start" dir="ltr" /></div>
          <div><label className="label text-[11.5px]">ساعت پایان</label><input type="time" required value={s.closeTime} onChange={(e) => setS({ ...s, closeTime: e.target.value })} className="input text-start" dir="ltr" /></div>
          <div><label className="label text-[11.5px]">فاصله بازه‌های رزرو (دقیقه)</label><input type="number" required min={15} max={240} step={15} value={s.slotIntervalMinutes} onChange={(e) => setS({ ...s, slotIntervalMinutes: Number(e.target.value) })} className="input text-start" dir="ltr" /></div>
          <div><label className="label text-[11.5px]">روزهای قابل رزرو از امروز</label><input type="number" required min={1} max={365} value={s.advanceBookingDays} onChange={(e) => setS({ ...s, advanceBookingDays: Number(e.target.value) })} className="input text-start" dir="ltr" /></div>
          <div><label className="label text-[11.5px]">حداکثر نفرات هر بازه زمانی</label><input type="number" required min={1} max={500} value={s.maxGuestsPerSlot} onChange={(e) => setS({ ...s, maxGuestsPerSlot: Number(e.target.value) })} className="input text-start" dir="ltr" /></div>
          <div><label className="label text-[11.5px]">حداکثر نفرات هر رزرو</label><input type="number" required min={1} max={100} value={s.maxGuestsPerReservation} onChange={(e) => setS({ ...s, maxGuestsPerReservation: Number(e.target.value) })} className="input text-start" dir="ltr" /></div>
          <label className="flex items-center gap-2 text-xs text-muted pt-6"><input type="checkbox" className="accent-[var(--amber)]" checked={s.tableSelectionEnabled} onChange={(e) => setS({ ...s, tableSelectionEnabled: e.target.checked })} />امکان انتخاب میز توسط مشتری</label>
        </div>
        <div><label className="label text-[11.5px]">روزهای تعطیل هفتگی (رزرو غیرفعال)</label><div className="flex flex-wrap gap-2">{JS_WEEKDAYS_FA.map((label, i) => <button type="button" key={i} onClick={() => toggleDay(i)} className={`rounded-full border px-3.5 py-1.5 text-[11.5px] font-semibold transition ${s.closedWeekdays.includes(i) ? "border-red-400/40 bg-red-400/10 text-red-200" : "border-line text-muted hover:text-cream"}`}>{label}</button>)}</div></div>
        <div className="grid md:grid-cols-2 gap-4">
          <div><label className="label text-[11.5px]">تعطیلات خاص (هر تاریخ در یک خط، فرمت YYYY-MM-DD)</label><textarea rows={3} value={holidaysText} onChange={(e) => setHolidaysText(e.target.value)} className="input text-start resize-y text-xs" dir="ltr" placeholder={"2026-03-21\n2026-04-01"} /></div>
          <div><label className="label text-[11.5px]">تاریخ‌های مسدود (هر تاریخ در یک خط، فرمت YYYY-MM-DD)</label><textarea rows={3} value={blockedText} onChange={(e) => setBlockedText(e.target.value)} className="input text-start resize-y text-xs" dir="ltr" placeholder="2026-05-10" /></div>
        </div>
        <button type="submit" disabled={sBusy} className="btn-primary text-sm py-2.5 px-6">{sBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}{sBusy ? "در حال ذخیره..." : "ذخیره تنظیمات رزرو"}</button>
      </form>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4"><div><h3 className="font-extrabold">میزهای کافه</h3><p className="text-[11.5px] text-muted mt-1">ظرفیت و نام میزها در صفحه رزرو و جلوگیری از رزرو تکراری استفاده می‌شود.</p></div>{!form && <button onClick={() => setForm({ ...blankTable })} className="btn-primary text-xs px-4 py-2.5"><Plus className="w-4 h-4" />میز جدید</button>}</div>
        {form && (
          <form onSubmit={saveTable} className="mb-4 rounded-2xl border border-amber/25 bg-amber/[0.04] p-5 space-y-4">
            <div className="flex items-center justify-between"><h4 className="font-extrabold text-sm">{form.id ? "ویرایش میز" : "افزودن میز جدید"}</h4><button type="button" onClick={() => setForm(null)} aria-label="بستن"><X className="w-4 h-4 text-muted" /></button></div>
            <div className="grid sm:grid-cols-4 gap-4 items-end">
              <div><label className="label text-[11.5px]">نام میز *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" placeholder="میز VIP ۱" /></div>
              <div><label className="label text-[11.5px]">ناحیه / موقعیت</label><input value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} className="input" placeholder="سالن اصلی، تراس..." /></div>
              <div><label className="label text-[11.5px]">ظرفیت (نفر) *</label><input type="number" required min={1} max={40} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} className="input text-start" dir="ltr" /></div>
              <label className="flex items-center gap-2 text-xs text-muted pb-3"><input type="checkbox" className="accent-[var(--amber)]" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />فعال</label>
            </div>
            <div className="flex gap-2"><button type="submit" disabled={tBusy} className="btn-primary text-sm py-2.5 px-6">{tBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}ذخیره میز</button><button type="button" onClick={() => setForm(null)} className="btn-outline text-sm py-2.5">انصراف</button></div>
          </form>
        )}
        <AdminCard className="overflow-hidden">
          {tables.length === 0 ? <AdminEmpty title="میزه‌ای ثبت نشده است" /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>نام میز</th><th>ناحیه</th><th>ظرفیت</th><th>رزروهای ثبت‌شده</th><th>وضعیت</th><th className="text-end">عملیات</th></tr></thead>
                <tbody>
                  {tables.map((t) => (
                    <tr key={t.id}>
                      <td className="font-bold">{t.name}</td><td className="text-muted">{t.zone || "—"}</td><td>{t.capacity.toLocaleString("fa-IR")} نفر</td><td>{t.bookings.toLocaleString("fa-IR")}</td>
                      <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${t.isActive ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : "border-white/10 bg-white/5 text-muted"}`}>{t.isActive ? "فعال" : "غیرفعال"}</span></td>
                      <td><div className="flex justify-end gap-1.5">
                        <button onClick={() => { setForm({ id: t.id, name: t.name, zone: t.zone, capacity: t.capacity, isActive: t.isActive }); window.scrollTo({ top: 0, behavior: "smooth" }); }} title="ویرایش" className="w-8 h-8 rounded-lg border border-line grid place-items-center text-muted hover:text-amber"><Pencil className="w-3.5 h-3.5" /></button>
                        <button onClick={() => removeTable(t)} title="حذف" className="w-8 h-8 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminCard>
      </div>
    </div>
  );
}

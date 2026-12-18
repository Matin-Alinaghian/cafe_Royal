"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, CheckCircle2, ChevronDown, Clock, Info, Loader2, Users, UtensilsCrossed } from "lucide-react";
import { useI18n, useToast } from "@/components/providers";
import { JalaliDatePicker } from "@/components/jalali-date-picker";
import { tehranTodayIso } from "@/lib/jalali";
import { formatDate, formatTime } from "@/lib/utils";

type Slot = { time: string; available: boolean; remainingCapacity: number; tables: { id: string; name: string; zone: string | null; capacity: number }[] };
type Availability = { valid: boolean; message?: string; slots: Slot[]; settings: { tableSelectionEnabled: boolean; maxGuestsPerReservation: number } };

export function ReservationClient({ initialDate, initialPartySize }: { initialDate: string; initialPartySize: number }) {
  const { locale, t } = useI18n();
  const { toast } = useToast();
  const fa = locale === "fa";
  const today = tehranTodayIso();
  const [date, setDate] = useState(initialDate);
  const [partySize, setPartySize] = useState(Math.max(1, Math.min(50, initialPartySize || 2)));
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [loading, setLoading] = useState(false);
  const [slotTime, setSlotTime] = useState("");
  const [tableId, setTableId] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [requests, setRequests] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ reservationNumber: string; date: string; timeSlot: string } | null>(null);

  const loadAvailability = useCallback(async (d: string, size: number) => {
    if (!d) {
      setAvailability(null);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/reservations/availability?date=${encodeURIComponent(d)}&partySize=${size}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      setAvailability(data);
    } catch (e) {
      setAvailability({ valid: false, message: e instanceof Error ? e.message : t.common.error, slots: [], settings: { tableSelectionEnabled: false, maxGuestsPerReservation: 12 } });
    } finally {
      setLoading(false);
    }
  }, [t.common.error]);

  useEffect(() => {
    void loadAvailability(date, partySize);
  }, [date, partySize, loadAvailability]);

  useEffect(() => {
    setSlotTime("");
    setTableId("");
  }, [date, partySize]);

  const selectedSlot = availability?.slots.find((s) => s.time === slotTime) ?? null;
  const maxGuests = availability?.settings.maxGuestsPerReservation ?? 12;
  const tableSelection = availability?.settings.tableSelectionEnabled ?? true;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError("");
    if (!date) { setError(t.reservations.selectDate); return; }
    if (!slotTime) { setError(t.reservations.chooseTime); return; }
    if (tableSelection && !tableId) { setError(fa ? "لطفاً میز مورد نظر را انتخاب کنید." : "Please choose a table."); return; }
    setSubmitting(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name, customerPhone: phone, customerEmail: email || null, date, timeSlot: slotTime, partySize,
          tableId: tableSelection ? tableId : null, specialRequests: requests || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.reservations.errorGeneric);
      setSuccess({ reservationNumber: data.reservationNumber, date: data.date, timeSlot: data.timeSlot });
      setSlotTime("");
      setTableId("");
      void loadAvailability(date, partySize);
      toast(t.reservations.successTitle);
    } catch (err) {
      const message = err instanceof Error ? err.message : t.reservations.errorGeneric;
      setError(message);
      toast(message, "error");
      void loadAvailability(date, partySize);
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="rounded-[30px] border border-emerald-400/25 bg-gradient-to-b from-emerald-400/[0.08] to-transparent p-8 md:p-10 text-center max-w-2xl mx-auto">
        <span className="w-16 h-16 mx-auto rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 grid place-items-center mb-5"><CheckCircle2 className="w-8 h-8" /></span>
        <h2 className="text-2xl font-extrabold">{t.reservations.successTitle}</h2>
        <p className="text-sm text-muted leading-8 mt-3">{t.reservations.successText.replace("{number}", success.reservationNumber)}</p>
        <div className="mt-6 rounded-2xl border border-line bg-black/20 p-5 grid sm:grid-cols-3 gap-4 text-sm">
          <div><p className="text-[11px] text-muted mb-1">{t.reservations.date}</p><p className="font-bold">{formatDate(success.date, locale)}</p></div>
          <div><p className="text-[11px] text-muted mb-1">{t.reservations.time}</p><p className="font-bold">{formatTime(success.timeSlot, locale)}</p></div>
          <div><p className="text-[11px] text-muted mb-1">{t.reservations.guests}</p><p className="font-bold">{partySize.toLocaleString(fa ? "fa-IR" : "en-US")} {t.reservations.person}</p></div>
        </div>
        <div className="mt-6 rounded-2xl border border-amber/20 bg-amber/[0.06] px-4 py-3 text-xs text-amber flex items-center justify-center gap-2"><Info className="w-4 h-4" />{t.reservations.pendingNote}</div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/account?tab=reservations" className="btn-primary">{t.reservations.viewAccount}</Link>
          <Link href="/menu" className="btn-outline">{t.nav.menu}</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
      <div className="space-y-5">
        <section className="rounded-[26px] border border-line bg-white/[0.03] p-5 md:p-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="res-date" className="label">{t.reservations.date} *</label>
              <JalaliDatePicker id="res-date" value={date} onChange={setDate} min={today} ariaLabel={t.reservations.date} />
            </div>
            <div>
              <label htmlFor="res-guests" className="label">{t.reservations.guests} *</label>
              <div className="relative">
                <Users className="w-4 h-4 text-amber absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <select id="res-guests" value={partySize} onChange={(e) => setPartySize(Number(e.target.value))} className="input input-icon-start input-icon-end appearance-none">
                  {Array.from({ length: Math.max(1, maxGuests) }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n} className="bg-panel">{n.toLocaleString(fa ? "fa-IR" : "en-US")} {t.reservations.person}</option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-muted absolute top-1/2 -translate-y-1/2 end-3.5 pointer-events-none" />
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[26px] border border-line bg-white/[0.03] p-5 md:p-6">
          <h2 className="text-base font-extrabold flex items-center gap-2 mb-4"><Clock className="w-4 h-4 text-amber" />{t.reservations.time} *</h2>
          {!date ? (
            <p className="rounded-2xl border border-dashed border-line p-5 text-sm text-muted text-center">{t.reservations.chooseDate}</p>
          ) : loading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-sm text-muted"><Loader2 className="w-4 h-4 animate-spin" />{t.common.loading}</div>
          ) : !availability?.valid ? (
            <div className="rounded-2xl border border-amber/25 bg-amber/[0.07] p-4 text-sm text-amber leading-7 flex items-start gap-2"><Info className="w-4 h-4 mt-1.5 shrink-0" />{availability?.message || t.reservations.noSlots}</div>
          ) : availability.slots.every((s) => !s.available) ? (
            <div className="rounded-2xl border border-amber/25 bg-amber/[0.07] p-4 text-sm text-amber leading-7">{t.reservations.noSlots}</div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
              {availability.slots.map((slot) => (
                <button
                  key={slot.time}
                  type="button"
                  disabled={!slot.available}
                  onClick={() => { setSlotTime(slot.time); setTableId(""); }}
                  className={`rounded-xl border px-2 py-2.5 text-[13px] font-bold transition ${slotTime === slot.time ? "border-amber bg-amber text-espresso" : slot.available ? "border-line text-cream/85 hover:border-amber/50 hover:text-amber" : "border-white/5 text-white/20 line-through cursor-not-allowed"}`}
                >
                  {formatTime(slot.time, locale)}
                </button>
              ))}
            </div>
          )}
        </section>

        {slotTime && selectedSlot && tableSelection && (
          <section className="rounded-[26px] border border-line bg-white/[0.03] p-5 md:p-6">
            <h2 className="text-base font-extrabold flex items-center gap-2 mb-1"><UtensilsCrossed className="w-4 h-4 text-amber" />{t.reservations.table} *</h2>
            <p className="text-xs text-muted mb-4">{fa ? `میزهای آزاد برای ${partySize.toLocaleString("fa-IR")} نفر در ساعت ${formatTime(slotTime, locale)}` : `Available tables for ${partySize} at ${slotTime}`}</p>
            {selectedSlot.tables.length === 0 ? (
              <p className="text-sm text-amber">{t.reservations.noSlots}</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2.5">
                {selectedSlot.tables.map((table) => (
                  <button key={table.id} type="button" onClick={() => setTableId(table.id)} className={`rounded-2xl border px-4 py-3 text-start transition ${tableId === table.id ? "border-amber bg-amber/10" : "border-line hover:border-amber/40"}`}>
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold">{table.name}</span>
                      <span className="text-[11px] text-muted">{t.reservations.capacity}: {table.capacity.toLocaleString(fa ? "fa-IR" : "en-US")}</span>
                    </span>
                    {table.zone && <span className="block text-[11px] text-muted mt-1">{table.zone}</span>}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="rounded-[26px] border border-line bg-white/[0.03] p-5 md:p-6">
          <h2 className="text-base font-extrabold mb-4">{fa ? "اطلاعات تماس" : "Contact details"}</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label htmlFor="res-name" className="label">{t.reservations.name} *</label><input id="res-name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="input" autoComplete="name" /></div>
            <div><label htmlFor="res-phone" className="label">{t.reservations.phone} *</label><input id="res-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} className="input text-start" dir="ltr" inputMode="tel" placeholder="09121234567" autoComplete="tel" /></div>
            <div className="sm:col-span-2"><label htmlFor="res-email" className="label">{t.reservations.email} <span className="text-muted font-normal">({t.common.optional})</span></label><input id="res-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input text-start" dir="ltr" autoComplete="email" /></div>
            <div className="sm:col-span-2"><label htmlFor="res-notes" className="label">{t.reservations.special} <span className="text-muted font-normal">({t.common.optional})</span></label><textarea id="res-notes" rows={3} maxLength={500} value={requests} onChange={(e) => setRequests(e.target.value)} className="input resize-none" placeholder={t.reservations.specialPlaceholder} /></div>
          </div>
          {error && <div role="alert" className="mt-4 rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-xs leading-6 text-red-200">{error}</div>}
          <button type="submit" disabled={submitting || loading} className="btn-primary w-full mt-5 py-4 text-[15px]">
            {submitting ? <><Loader2 className="w-4 h-4 animate-spin" />{t.reservations.submitting}</> : t.reservations.submit}
          </button>
        </section>
      </div>

      <aside className="rounded-[26px] border border-line bg-gradient-to-b from-card/90 to-card2/95 p-5 md:p-6 lg:sticky lg:top-[96px] space-y-4">
        <h2 className="text-lg font-extrabold flex items-center gap-2"><CalendarDays className="w-5 h-5 text-amber" />{t.reservations.summary}</h2>
        <dl className="space-y-3 text-[13px]">
          <div className="flex justify-between gap-3"><dt className="text-muted">{t.reservations.date}</dt><dd className="font-bold">{date ? formatDate(date, locale) : "—"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">{t.reservations.time}</dt><dd className="font-bold">{slotTime ? formatTime(slotTime, locale) : "—"}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">{t.reservations.guests}</dt><dd className="font-bold">{partySize.toLocaleString(fa ? "fa-IR" : "en-US")} {t.reservations.person}</dd></div>
          {tableSelection && <div className="flex justify-between gap-3"><dt className="text-muted">{t.reservations.tableLabel}</dt><dd className="font-bold text-end">{selectedSlot?.tables.find((x) => x.id === tableId)?.name ?? "—"}</dd></div>}
        </dl>
        <div className="hairline" />
        <ul className="space-y-3 text-[12px] text-muted leading-6">
          <li className="flex items-start gap-2"><Info className="w-4 h-4 text-amber shrink-0 mt-0.5" />{t.reservations.pendingNote}</li>
          <li className="flex items-start gap-2"><Clock className="w-4 h-4 text-amber shrink-0 mt-0.5" />{fa ? "لطفاً ۱۰ دقیقه قبل از ساعت رزرو در کافه باشید. میز تا ۱۵ دقیقه پس از ساعت رزرو نگه داشته می‌شود." : "Please arrive 10 minutes early. Tables are held for 15 minutes after the reserved time."}</li>
          <li className="flex items-start gap-2"><Users className="w-4 h-4 text-amber shrink-0 mt-0.5" />{t.reservations.loginNote}</li>
        </ul>
      </aside>
    </form>
  );
}

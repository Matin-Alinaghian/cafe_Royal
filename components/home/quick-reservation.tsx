"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, Users } from "lucide-react";
import { useI18n } from "@/components/providers";
import { JalaliDatePicker } from "@/components/jalali-date-picker";
import { tehranTodayIso } from "@/lib/jalali";

export function QuickReservation({ detailed = true }: { detailed?: boolean }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const today = tehranTodayIso();
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState(2);

  function go() {
    const params = new URLSearchParams();
    if (date) params.set("date", date);
    params.set("partySize", String(guests));
    router.push(`/reservations?${params.toString()}`);
  }

  return (
    <div className="rounded-[26px] border border-line bg-gradient-to-b from-tone1/90 to-tone2/95 p-5 md:p-6 relative overflow-hidden">
      <div className="absolute -top-16 -end-16 w-40 h-40 rounded-full bg-amber/10 blur-3xl pointer-events-none" />
      <div className="relative">
        <div className="flex items-center gap-2 text-amber text-xs font-bold mb-2">
          <CalendarDays className="w-4 h-4" />
          {t.home.quickReserve}
        </div>
        <h3 className="text-xl font-extrabold mb-1.5">{t.reservations.title.split(" at ")[0].split(" در ")[0]}</h3>
        <p className="text-xs leading-6 text-muted mb-5">{t.home.quickReserveText}</p>

        <div className="space-y-3">
          {detailed && (
            <div>
              <label htmlFor="quick-date" className="block text-[11px] text-muted mb-1.5">
                {t.reservations.date}
              </label>
              <JalaliDatePicker id="quick-date" value={date} onChange={setDate} min={today} ariaLabel={t.reservations.date} />
            </div>
          )}
          <div>
            <label htmlFor="quick-guests" className="block text-[11px] text-muted mb-1.5">
              {t.home.guests}
            </label>
            <div className="relative">
              <Users className="w-4 h-4 text-amber absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
              <select id="quick-guests" value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="input input-icon-start input-icon-end appearance-none">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n} className="bg-panel">
                    {n.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")} {t.reservations.person}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-muted absolute top-1/2 -translate-y-1/2 end-3.5 pointer-events-none" />
            </div>
          </div>
        </div>

        <button onClick={go} className="btn-primary w-full mt-5 py-3.5">
          {t.home.bookNow}
        </button>
        <p className="text-[10.5px] text-muted/80 text-center mt-3 leading-5">{t.reservations.pendingNote}</p>
      </div>
    </div>
  );
}

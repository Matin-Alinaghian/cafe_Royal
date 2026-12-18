"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/components/providers";
import {
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
  WEEKDAYS_EN,
  WEEKDAYS_FA,
  formatJalali,
  isoToJalali,
  jalaliMonthLength,
  jalaliMonthStartColumn,
  jalaliToIso,
  tehranTodayIso,
} from "@/lib/jalali";

type Props = {
  id?: string;
  /** Selected date as Gregorian ISO "YYYY-MM-DD", or "" when empty. */
  value: string;
  onChange: (iso: string) => void;
  /** Earliest selectable date (ISO). Defaults to today in Tehran. */
  min?: string;
  /** Latest selectable date (ISO). */
  max?: string;
  placeholder?: string;
  className?: string;
  clearable?: boolean;
  ariaLabel?: string;
};

/**
 * Persian (Jalali) date picker. Shows the selected date in the Persian calendar,
 * opens a Persian month grid and always reports the Gregorian ISO value.
 */
export function JalaliDatePicker({ id, value, onChange, min, max, placeholder, className = "", clearable = true, ariaLabel }: Props) {
  const { locale } = useI18n();
  const fa = locale === "fa";
  const today = useMemo(() => tehranTodayIso(), []);
  const minIso = min || today;
  const months = fa ? JALALI_MONTHS_FA : JALALI_MONTHS_EN;
  const weekdays = fa ? WEEKDAYS_FA : WEEKDAYS_EN;

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<{ jy: number; jm: number }>(() => {
    const j = isoToJalali(value) ?? isoToJalali(today);
    return j ? { jy: j.jy, jm: j.jm } : { jy: 1405, jm: 1 };
  });
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  const place = useCallback(() => {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.min(304, window.innerWidth - 24);
    const estimatedHeight = 348;
    let left = fa ? r.right - width : r.left;
    left = Math.max(12, Math.min(left, window.innerWidth - width - 12));
    let top = r.bottom + 8;
    if (top + estimatedHeight > window.innerHeight - 12) top = Math.max(12, r.top - estimatedHeight - 8);
    setPos({ top, left, width });
  }, [fa]);

  const close = useCallback((focusTrigger = false) => {
    setOpen(false);
    if (focusTrigger) btnRef.current?.focus();
  }, []);

  function toggle() {
    if (open) {
      close();
      return;
    }
    const j = isoToJalali(value) ?? isoToJalali(today);
    if (j) setView({ jy: j.jy, jm: j.jm });
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    place();
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    const onScroll = () => place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", onScroll, true);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, place, close]);

  const minJ = isoToJalali(minIso);
  const maxJ = max ? isoToJalali(max) : null;
  const monthIndex = (j: { jy: number; jm: number }) => j.jy * 12 + j.jm;
  const prevDisabled = minJ ? monthIndex(view) <= monthIndex({ jy: minJ.jy, jm: minJ.jm }) : false;
  const nextDisabled = maxJ ? monthIndex(view) >= monthIndex({ jy: maxJ.jy, jm: maxJ.jm }) : false;

  function shiftMonth(delta: number) {
    setView((v) => {
      let jy = v.jy;
      let jm = v.jm + delta;
      if (jm < 1) { jm = 12; jy -= 1; }
      else if (jm > 12) { jm = 1; jy += 1; }
      return { jy, jm };
    });
  }

  function select(iso: string) {
    onChange(iso);
    close(true);
  }

  const monthLength = jalaliMonthLength(view.jy, view.jm);
  const startColumn = jalaliMonthStartColumn(view.jy, view.jm);
  const days: (string | null)[] = [
    ...Array.from({ length: startColumn }, () => null),
    ...Array.from({ length: monthLength }, (_, i) => jalaliToIso(view.jy, view.jm, i + 1)),
  ];
  const num = (n: number) => n.toLocaleString(fa ? "fa-IR" : "en-US", { useGrouping: false });
  const PrevIcon = fa ? ChevronRight : ChevronLeft;
  const NextIcon = fa ? ChevronLeft : ChevronRight;
  const todayAllowed = today >= minIso && (!max || today <= max);

  return (
    <div className={`relative ${className}`}>
      <button
        ref={btnRef}
        type="button"
        id={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={toggle}
        className={`input flex items-center gap-2 text-start ${open ? "!border-amber" : ""}`}
      >
        <CalendarDays className="w-4 h-4 text-amber shrink-0" />
        <span className={`flex-1 truncate ${value ? "text-cream font-semibold" : "text-muted/60"}`}>
          {value ? formatJalali(value, locale) : placeholder || (fa ? "انتخاب تاریخ" : "Choose a date")}
        </span>
        <ChevronDown className={`w-4 h-4 text-muted shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && pos && typeof document !== "undefined" && createPortal(
        <div
          ref={popRef}
          role="dialog"
          aria-label={fa ? "انتخاب تاریخ شمسی" : "Choose a Persian date"}
          dir={fa ? "rtl" : "ltr"}
          style={{ position: "fixed", top: pos.top, left: pos.left, width: pos.width }}
          className="z-[95] rounded-2xl border border-amber/25 bg-panel p-3 shadow-[0_24px_60px_-12px_rgba(0,0,0,.85)]"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              disabled={prevDisabled}
              aria-label={fa ? "ماه قبل" : "Previous month"}
              className="w-9 h-9 rounded-xl border border-line text-amber grid place-items-center hover:border-amber/50 disabled:opacity-25 disabled:cursor-not-allowed"
            >
              <PrevIcon className="w-4 h-4" />
            </button>
            <p className="text-sm font-extrabold text-cream" aria-live="polite">
              {months[view.jm - 1]} {num(view.jy)}
            </p>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              disabled={nextDisabled}
              aria-label={fa ? "ماه بعد" : "Next month"}
              className="w-9 h-9 rounded-xl border border-line text-amber grid place-items-center hover:border-amber/50 disabled:opacity-25 disabled:cursor-not-allowed"
            >
              <NextIcon className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1">
            {weekdays.map((w) => (
              <span key={w} className="text-center text-[10.5px] font-bold text-muted py-1">{w}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {days.map((iso, i) => {
              if (!iso) return <span key={`blank-${i}`} aria-hidden="true" />;
              const j = isoToJalali(iso);
              const selected = iso === value;
              const disabled = iso < minIso || (max ? iso > max : false);
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  aria-label={j ? `${num(j.jd)} ${months[j.jm - 1]} ${num(j.jy)}` : iso}
                  onClick={() => select(iso)}
                  className={`h-9 rounded-xl text-[13px] font-bold transition ${
                    selected
                      ? "bg-amber text-espresso"
                      : iso === today
                        ? "border border-amber/50 text-amber hover:bg-amber/10"
                        : disabled
                          ? "text-white/20 cursor-not-allowed"
                          : "text-cream/85 hover:bg-white/[0.08]"
                  }`}
                >
                  {j ? num(j.jd) : ""}
                </button>
              );
            })}
          </div>

          <div className="hairline my-3" />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => select(today)}
              disabled={!todayAllowed}
              className="text-[11.5px] font-bold text-amber hover:text-cream transition disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {fa ? "امروز" : "Today"}
            </button>
            {clearable && value && (
              <button
                type="button"
                onClick={() => { onChange(""); close(true); }}
                className="text-[11.5px] text-muted hover:text-red-300 transition"
              >
                {fa ? "پاک کردن تاریخ" : "Clear date"}
              </button>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

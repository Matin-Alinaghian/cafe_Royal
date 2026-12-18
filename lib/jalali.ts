import { tehranDateString } from "@/lib/utils";

/** Jalali (Solar Hijri) date utilities built on the built-in Intl Persian calendar. No external dependency. */
export type JalaliDate = { jy: number; jm: number; jd: number };

export const JALALI_MONTHS_FA = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
export const JALALI_MONTHS_EN = ["Farvardin", "Ordibehesht", "Khordad", "Tir", "Mordad", "Shahrivar", "Mehr", "Aban", "Azar", "Dey", "Bahman", "Esfand"];
/** Week starts on Saturday in Iran. */
export const WEEKDAYS_FA = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
export const WEEKDAYS_EN = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

const jalaliFormatter = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  timeZone: "UTC",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

function msToJalali(ms: number): JalaliDate | null {
  const parts = jalaliFormatter.formatToParts(new Date(ms));
  const num = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const jy = num("year");
  const jm = num("month");
  const jd = num("day");
  return jy && jm && jd ? { jy, jm, jd } : null;
}

function isoToUtcMs(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
  return Number.isNaN(ms) ? null : ms;
}

/** Today's date in Tehran as an ISO "YYYY-MM-DD" string. */
export function tehranTodayIso(): string {
  return tehranDateString();
}

/** Gregorian ISO date ("YYYY-MM-DD") → Jalali parts. */
export function isoToJalali(iso: string): JalaliDate | null {
  const ms = isoToUtcMs(iso);
  return ms == null ? null : msToJalali(ms);
}

const yearStartCache = new Map<number, number | null>();

/** UTC noon timestamp of 1 Farvardin of a Jalali year. Nowruz is always 19–22 March. */
function jalaliYearStart(jy: number): number | null {
  if (yearStartCache.has(jy)) return yearStartCache.get(jy) ?? null;
  const start = Date.UTC(jy + 621, 2, 18, 12);
  let found: number | null = null;
  for (let i = 0; i < 8; i++) {
    const ms = start + i * 86400000;
    const j = msToJalali(ms);
    if (j && j.jy === jy && j.jm === 1 && j.jd === 1) {
      found = ms;
      break;
    }
  }
  yearStartCache.set(jy, found);
  return found;
}

/** Number of days in a Jalali year: 365 or 366 (leap). */
export function jalaliYearLength(jy: number): number {
  const a = jalaliYearStart(jy);
  const b = jalaliYearStart(jy + 1);
  if (a == null || b == null) return 365;
  return Math.round((b - a) / 86400000);
}

/** Number of days in a Jalali month: 31 for months 1–6, 30 for 7–11, 29 or 30 for Esfand. */
export function jalaliMonthLength(jy: number, jm: number): number {
  if (jm < 1 || jm > 12) return 0;
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return jalaliYearLength(jy) - 336;
}

/** Jalali parts → Gregorian ISO date ("YYYY-MM-DD"), or null when the date does not exist. */
export function jalaliToIso(jy: number, jm: number, jd: number): string | null {
  const len = jalaliMonthLength(jy, jm);
  if (jd < 1 || jd > len) return null;
  const start = jalaliYearStart(jy);
  if (start == null) return null;
  let offset = jd - 1;
  for (let m = 1; m < jm; m++) offset += jalaliMonthLength(jy, m);
  return new Date(start + offset * 86400000).toISOString().slice(0, 10);
}

/** "۲۶ آذر ۱۴۰۵" (fa) or "26 Azar 1405" (en) for a Gregorian ISO date. */
export function formatJalali(iso: string, locale: "fa" | "en" = "fa"): string {
  const j = isoToJalali(iso);
  if (!j) return iso;
  if (locale === "fa") {
    // Years must not get a thousands separator: ۱۴۰۵, not ۱٬۴۰۵.
    return `${j.jd.toLocaleString("fa-IR", { useGrouping: false })} ${JALALI_MONTHS_FA[j.jm - 1]} ${j.jy.toLocaleString("fa-IR", { useGrouping: false })}`;
  }
  return `${j.jd} ${JALALI_MONTHS_EN[j.jm - 1]} ${j.jy}`;
}

/** Column index (0 = Saturday … 6 = Friday) of the first day of a Jalali month. */
export function jalaliMonthStartColumn(jy: number, jm: number): number {
  const iso = jalaliToIso(jy, jm, 1);
  if (!iso) return 0;
  const ms = isoToUtcMs(iso);
  if (ms == null) return 0;
  return (new Date(ms).getUTCDay() + 1) % 7;
}

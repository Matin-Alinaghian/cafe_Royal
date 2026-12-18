import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format an integer Toman amount with Persian or English grouping. */
export function formatPrice(amount: number, locale: "fa" | "en" = "fa"): string {
  const n = Math.round(Number.isFinite(amount) ? amount : 0);
  if (locale === "fa") {
    return `${n.toLocaleString("fa-IR")} تومان`;
  }
  return `${n.toLocaleString("en-US")} Toman`;
}

export function formatNumber(value: number, locale: "fa" | "en" = "fa"): string {
  return value.toLocaleString(locale === "fa" ? "fa-IR" : "en-US");
}

/** Gregorian date → readable Jalali date (Persian calendar) or English date. */
export function formatDate(date: Date | string, locale: "fa" | "en" = "fa", withTime = false): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  if (locale === "fa") {
    const options: Intl.DateTimeFormatOptions = {
      calendar: "persian",
      year: "numeric",
      month: "long",
      day: "numeric",
      ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    };
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", options).format(d);
  }
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(d);
}

export function formatTime(time: string, locale: "fa" | "en" = "fa"): string {
  if (locale === "fa") {
    const [h, m] = time.split(":");
    return `${Number(h).toLocaleString("fa-IR")}:${m.padStart(2, "0")}`;
  }
  return time;
}

/** Local date in Asia/Tehran as YYYY-MM-DD. */
export function tehranDateString(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

/** Convert YYYY-MM-DD to a UTC-midnight Date suitable for @db.Date columns. */
export function parseDateOnly(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function startOfTehranDay(date = new Date()): Date {
  // Tehran is UTC+03:30 (no DST since 2022).
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date).reduce<Record<string, string>>((acc, p) => {
    acc[p.type] = p.value;
    return acc;
  }, {});
  // Midnight Tehran = current Tehran wall time minus elapsed time today, then offset +03:30.
  const tehranAsUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour === "24" ? "0" : parts.hour),
    Number(parts.minute),
    Number(parts.second)
  );
  const offsetMs = 3.5 * 60 * 60 * 1000;
  return new Date(tehranAsUtc - offsetMs);
}

export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Normalize Iranian phone numbers to 09xxxxxxxxx. Returns null when invalid. */
export function normalizePhone(input: string): string | null {
  let p = toEnglishDigits(input).replace(/[\s\-()]/g, "").trim();
  if (p.startsWith("+98")) p = `0${p.slice(3)}`;
  else if (p.startsWith("0098")) p = `0${p.slice(4)}`;
  else if (p.startsWith("98") && p.length === 12) p = `0${p.slice(2)}`;
  else if (p.startsWith("9") && p.length === 10) p = `0${p}`;
  return /^09\d{9}$/.test(p) ? p : null;
}

export function maskPhone(phone: string): string {
  if (phone.length < 7) return phone;
  return `${phone.slice(0, 4)}***${phone.slice(-3)}`;
}

export function truncate(text: string, length = 80): string {
  return text.length > length ? `${text.slice(0, length - 1)}…` : text;
}

export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function orderNumber(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `RC-${y}${m}${d}-${rand}`;
}

export function reservationNumber(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(100 + Math.random() * 900);
  return `RS-${y}${m}${d}-${rand}`;
}

import { cache } from "react";
import { cookies } from "next/headers";
import { fa, type Dictionary, type Locale } from "./i18n-core";
import { enCore } from "./i18n-en-core";
import { enMore } from "./i18n-en-more";

export type { Dictionary, Locale };
export { fa };

export const en: Dictionary = { ...enCore, ...enMore };

export const dictionaries: Record<Locale, Dictionary> = { fa, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** Read the storefront language from the rc_lang cookie. Persian is the default. */
async function _getLocale(): Promise<Locale> {
  try {
    const jar = await cookies();
    return jar.get("rc_lang")?.value === "en" ? "en" : "fa";
  } catch {
    return "fa";
  }
}

export function pick<T>(locale: Locale, faValue: T, enValue: T): T {
  return locale === "fa" ? faValue : enValue;
}

/** Replace {key} placeholders in a dictionary string. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? `{${key}}`));
}

// Dedupe cookie reads inside a single request.
export const getLocale = cache(_getLocale);

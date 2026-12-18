"use client";

import { useEffect, useState } from "react";
import { Palette } from "lucide-react";
import { useI18n } from "@/components/providers";

const STORAGE_KEY = "rc_theme_v1";

/** Switches the storefront between the default espresso theme and the violet theme. */
export function ThemeToggle() {
  const { locale } = useI18n();
  const fa = locale === "fa";
  const [violet, setViolet] = useState(false);

  useEffect(() => {
    setViolet(document.documentElement.getAttribute("data-theme") === "violet");
  }, []);

  const toggle = () => {
    const next = !violet;
    setViolet(next);
    if (next) document.documentElement.setAttribute("data-theme", "violet");
    else document.documentElement.removeAttribute("data-theme");
    try {
      localStorage.setItem(STORAGE_KEY, next ? "violet" : "espresso");
    } catch {
      // Storage can be unavailable in private mode; the theme still applies for this page view.
    }
  };

  const label = violet
    ? fa ? "تغییر به تم قهوه‌ای" : "Switch to espresso theme"
    : fa ? "تغییر به تم بنفش" : "Switch to violet theme";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      aria-pressed={violet}
      className="w-9 h-9 sm:w-auto sm:h-10 px-2 sm:px-3 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-bold text-cream/85 hover:text-amber hover:bg-amber/10 transition"
    >
      <Palette className="w-4 h-4" />
      <span className="hidden min-[400px]:inline">{violet ? (fa ? "قهوه‌ای" : "Espresso") : fa ? "بنفش" : "Violet"}</span>
    </button>
  );
}

import Link from "next/link";

export function Logo({ locale = "fa", compact = false }: { locale?: "fa" | "en"; compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2 sm:gap-3 group shrink-0" aria-label="Royal Coffee">
      <span className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-amber/25 to-caramel/10 border border-amber/35 grid place-items-center text-amber shadow-[0_0_30px_-8px_rgba(233,161,90,.55)] group-hover:border-amber/70 transition">
        <svg viewBox="0 0 48 48" className="w-6 h-6 sm:w-7 sm:h-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 24h22v8a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9v-8Z" />
          <path d="M34 26h2.5a4.5 4.5 0 0 1 0 9H34" />
          <path d="M18 19c-2-3 2-4 0-7M25 19c-2-3 2-4 0-7M31 19c-2-3 2-4 0-7" opacity=".85" />
          <path d="M9 44h28" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[18px] sm:text-[21px] font-black tracking-tight text-amber" style={{ fontFamily: langFont(locale) }}>
          {locale === "fa" ? "رویال کافی" : "Royal Coffee"}
        </span>
        {!compact && <span className="hidden sm:block text-[10px] text-cream/65 tracking-[0.16em] mt-1.5 font-medium">Taste the Royal Life</span>}
      </span>
    </Link>
  );
}

function langFont(locale: "fa" | "en") {
  return locale === "fa" ? "Vazirmatn, sans-serif" : "'Cormorant Garamond', Vazirmatn, serif";
}

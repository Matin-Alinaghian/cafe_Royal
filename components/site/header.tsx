"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Languages, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { useCart, useI18n } from "@/components/providers";

export type HeaderNavItem = { id: string; labelFa: string; labelEn: string; href: string };

export function Header({ navItems, user }: { navItems: HeaderNavItem[]; user: { name: string } | null }) {
  const { t, locale, switchLocale, switching } = useI18n();
  const { count, setCartOpen } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const links = navItems.map((item) => ({
    ...item,
    label: locale === "fa" ? item.labelFa : item.labelEn,
    active: item.href === "/" ? pathname === "/" : pathname.startsWith(item.href),
  }));

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 no-print transition-all duration-300 ${
        scrolled || mobileOpen
          ? "bg-tone3/88 backdrop-blur-xl border-b border-line shadow-[0_18px_50px_-24px_rgba(0,0,0,.85)]"
          : "bg-gradient-to-b from-deep/85 via-deep/35 to-transparent border-b border-transparent"
      }`}
    >
      <div className="container-x flex h-[76px] items-center justify-between gap-2 sm:gap-4">
        <Logo locale={locale} />

        <nav className="hidden lg:flex items-center gap-1 rounded-full border border-amber/10 bg-black/15 px-1.5 py-1.5 backdrop-blur-md" aria-label={locale === "fa" ? "منوی اصلی" : "Main navigation"}>
          {links.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className={`relative rounded-full px-4 py-2 text-[13.5px] font-semibold transition-colors ${
                item.active ? "text-amber" : "text-cream/80 hover:text-cream"
              }`}
            >
              {item.label}
              {item.active && <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-5 h-0.5 rounded-full bg-amber" />}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <Link href="/menu#search" aria-label={t.nav.search} className="hidden sm:grid w-9 h-9 sm:w-10 sm:h-10 rounded-full place-items-center text-cream/85 hover:text-amber hover:bg-amber/10 transition">
            <Search className="w-[18px] h-[18px]" />
          </Link>

          <ThemeToggle />

          <button
            onClick={() => switchLocale(locale === "fa" ? "en" : "fa")}
            disabled={switching}
            aria-label={t.common.language}
            className="w-9 h-9 sm:w-auto sm:h-10 px-2 sm:px-3 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-bold text-cream/85 hover:text-amber hover:bg-amber/10 transition disabled:opacity-50"
          >
            <Languages className="w-4 h-4" />
            <span className="hidden min-[400px]:inline">{locale === "fa" ? "EN" : "فا"}</span>
          </button>

          <Link
            href={user ? "/account" : "/login"}
            aria-label={user ? t.nav.account : t.nav.login}
            className="hidden sm:inline-flex h-10 items-center gap-2 rounded-full px-2.5 hover:bg-amber/10 transition"
          >
            {user ? (
              <>
                <span className="w-8 h-8 rounded-full bg-gradient-to-br from-amber to-caramel text-espresso grid place-items-center text-sm font-black">
                  {user.name.trim().charAt(0)}
                </span>
                <span className="text-xs font-semibold text-cream/85 max-w-20 truncate">{user.name.split(" ")[0]}</span>
              </>
            ) : (
              <span className="w-9 h-9 rounded-full border border-amber/25 grid place-items-center text-cream/85">
                <UserRound className="w-[17px] h-[17px]" />
              </span>
            )}
          </Link>

          <button
            onClick={() => setCartOpen(true)}
            aria-label={t.nav.cart}
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full grid place-items-center text-cream/90 hover:text-amber hover:bg-amber/10 transition"
          >
            <ShoppingBag className="w-[19px] h-[19px]" />
            {count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-amber text-espresso text-[10px] font-black grid place-items-center px-1 shadow-lg">
                {count.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")}
              </span>
            )}
          </button>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? t.common.close : "Menu"}
            aria-expanded={mobileOpen}
            className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full grid place-items-center text-cream hover:bg-amber/10 transition"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:hidden overflow-hidden border-t border-line bg-tone3/97"
          >
            <div className="container-x py-5 flex flex-col gap-1">
              {links.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`rounded-xl px-4 py-3 text-sm font-semibold ${item.active ? "bg-amber/12 text-amber" : "text-cream/85 hover:bg-white/5"}`}
                >
                  {item.label}
                </Link>
              ))}
              <Link href="/menu#search" className="btn-outline py-2.5 text-sm">
                <Search className="w-4 h-4" />
                {t.nav.search}
              </Link>
              <div className="hairline my-3" />
              <div className="grid grid-cols-2 gap-2">
                <Link href={user ? "/account" : "/login"} className="btn-outline py-2.5 text-sm">
                  <UserRound className="w-4 h-4" />
                  {user ? t.nav.account : t.nav.login}
                </Link>
                <Link href="/track" className="btn-outline py-2.5 text-sm">
                  {t.nav.track}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

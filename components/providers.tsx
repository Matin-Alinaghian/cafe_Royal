"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n-core";

// ── Locale ──────────────────────────────────────────────────────────

type LocaleContextValue = {
  locale: Locale;
  t: Dictionary;
  dir: "rtl" | "ltr";
  switching: boolean;
  switchLocale: (next: Locale) => Promise<void>;
};
const LocaleContext = createContext<LocaleContextValue | null>(null);

export function useI18n(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useI18n must be used inside Providers");
  return ctx;
}

// ── Toasts ──────────────────────────────────────────────────────────

type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; message: string; kind: ToastKind };
type ToastContextValue = { toast: (message: string, kind?: ToastKind) => void };
const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside Providers");
  return ctx;
}

// ── Cart ────────────────────────────────────────────────────────────

export type CartOption = { groupId: string; nameFa: string; nameEn: string; choiceId: string; labelFa: string; labelEn: string; priceDelta: number };

export type CartItem = {
  key: string;
  productId: string;
  slug: string;
  nameFa: string;
  nameEn: string;
  image: string;
  unitPrice: number;
  quantity: number;
  variantId: string | null;
  variantLabelFa: string | null;
  variantLabelEn: string | null;
  optionChoiceIds: string[];
  options: CartOption[];
};

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  ready: boolean;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addItem: (item: CartItem, quantity?: number) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
};
const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside Providers");
  return ctx;
}

const CART_KEY = "rc_cart_v1";

export function cartItemKey(productId: string, variantId?: string | null, optionChoiceIds?: string[]): string {
  return `${productId}|${variantId ?? ""}|${[...(optionChoiceIds ?? [])].sort().join(",")}`;
}

function CartDrawer() {
  const { t, locale, dir } = useI18n();
  const { items, cartOpen, setCartOpen, updateQuantity, removeItem, subtotal, count, clearCart } = useCart();
  const router = useRouter();
  const sideClass = dir === "rtl" ? "left-0" : "right-0";

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [cartOpen, setCartOpen]);

  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.div className="fixed inset-0 z-[90] no-print" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button aria-label={t.common.close} className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <motion.aside
            initial={{ x: dir === "rtl" ? "-100%" : "100%" }}
            animate={{ x: 0 }}
            exit={{ x: dir === "rtl" ? "-100%" : "100%" }}
            transition={{ type: "tween", duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={`absolute top-0 bottom-0 ${sideClass} w-full max-w-[430px] bg-tone2 border-x border-line shadow-2xl flex flex-col`}
            role="dialog"
            aria-modal="true"
            aria-label={t.cart.title}
          >
            <div className="flex items-center justify-between px-5 py-5 border-b border-line">
              <h2 className="text-lg font-extrabold flex items-center gap-2">
                {t.cart.title}
                <span className="text-xs font-medium text-muted">({count.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")})</span>
              </h2>
              <button onClick={() => setCartOpen(false)} className="p-2 rounded-full hover:bg-white/5 text-muted hover:text-cream" aria-label={t.common.close}>
                <X className="w-5 h-5" />
              </button>
            </div>
            {items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 px-8 text-center">
                <div className="w-20 h-20 rounded-full bg-coffee/30 flex items-center justify-center text-3xl">☕</div>
                <p className="font-bold text-lg">{t.cart.empty}</p>
                <p className="text-sm text-muted leading-7">{t.cart.emptyText}</p>
                <button
                  className="btn-primary mt-2"
                  onClick={() => {
                    setCartOpen(false);
                    router.push("/menu");
                  }}
                >
                  {t.cart.startShopping}
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                  {items.map((item) => (
                    <div key={item.key} className="flex gap-3 rounded-2xl bg-white/[0.035] border border-line p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.image} alt={locale === "fa" ? item.nameFa : item.nameEn} className="w-20 h-20 rounded-xl object-cover shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-sm leading-6">{locale === "fa" ? item.nameFa : item.nameEn}</p>
                          <button onClick={() => removeItem(item.key)} className="text-muted hover:text-red-400 p-1" aria-label={t.common.remove}>
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        {(item.variantLabelFa || item.options.length > 0) && (
                          <p className="text-[11px] text-muted mt-0.5 line-clamp-2">
                            {[
                              locale === "fa" ? item.variantLabelFa : item.variantLabelEn,
                              ...item.options.map((o) => (locale === "fa" ? o.labelFa : o.labelEn)),
                            ]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                        )}
                        <div className="flex items-center justify-between mt-2">
                          <div className="inline-flex items-center rounded-lg border border-line bg-black/20">
                            <button className="w-7 h-7 text-amber hover:bg-white/5" onClick={() => updateQuantity(item.key, item.quantity - 1)} aria-label="-">−</button>
                            <span className="w-7 text-center text-xs font-bold">{item.quantity.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")}</span>
                            <button className="w-7 h-7 text-amber hover:bg-white/5 disabled:opacity-30" onClick={() => updateQuantity(item.key, item.quantity + 1)} disabled={item.quantity >= 20} aria-label="+">+</button>
                          </div>
                          <span className="text-sm font-extrabold text-amber">{formatMoney(item.unitPrice * item.quantity, locale)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-line px-5 py-4 space-y-3 bg-tone3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted">{t.common.subtotal}</span>
                    <span className="font-extrabold text-amber text-lg">{formatMoney(subtotal, locale)}</span>
                  </div>
                  <button
                    className="btn-primary w-full py-3.5"
                    onClick={() => {
                      setCartOpen(false);
                      router.push("/checkout");
                    }}
                  >
                    {t.cart.checkout}
                  </button>
                  <div className="flex items-center justify-between text-xs text-muted">
                    <button className="hover:text-cream" onClick={clearCart}>
                      {t.cart.clearCart}
                    </button>
                    <button
                      className="hover:text-cream"
                      onClick={() => {
                        setCartOpen(false);
                        router.push("/cart");
                      }}
                    >
                      {t.cart.title}
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function formatMoney(amount: number, locale: Locale): string {
  const n = Math.round(amount).toLocaleString(locale === "fa" ? "fa-IR" : "en-US");
  return locale === "fa" ? `${n} تومان` : `${n} Toman`;
}

// ── Root provider ───────────────────────────────────────────────────

export function Providers({ children, locale, dict, dir }: { children: ReactNode; locale: Locale; dict: Dictionary; dir: "rtl" | "ltr" }) {
  const router = useRouter();
  const [switching, setSwitching] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastId = useRef(0);

  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed.filter((i) => i && typeof i.productId === "string" && i.quantity > 0));
      }
    } catch {
      // ignore corrupted cart
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // storage unavailable
    }
  }, [items, ready]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== CART_KEY || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue);
        if (Array.isArray(parsed)) setItems(parsed);
      } catch {
        // ignore
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toast = useCallback((message: string, kind: ToastKind = "success") => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 3800);
  }, []);

  const switchLocale = useCallback(
    async (next: Locale) => {
      if (next === locale || switching) return;
      setSwitching(true);
      try {
        await fetch("/api/locale", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale: next }) });
        router.refresh();
      } finally {
        window.setTimeout(() => setSwitching(false), 500);
      }
    },
    [locale, router, switching]
  );

  const addItem = useCallback((item: CartItem, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.key === item.key);
      if (existing) {
        return prev.map((i) => (i.key === item.key ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i));
      }
      return [...prev, { ...item, quantity: Math.min(20, Math.max(1, quantity)) }];
    });
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.key !== key)
        : prev.map((i) => (i.key === key ? { ...i, quantity: Math.min(20, Math.floor(quantity)) } : i))
    );
  }, []);

  const removeItem = useCallback((key: string) => setItems((prev) => prev.filter((i) => i.key !== key)), []);
  const clearCart = useCallback(() => setItems([]), []);

  const count = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0), [items]);

  const localeValue = useMemo<LocaleContextValue>(
    () => ({ locale, t: dict, dir, switching, switchLocale }),
    [locale, dict, dir, switching, switchLocale]
  );
  const cartValue = useMemo<CartContextValue>(
    () => ({ items, count, subtotal, ready, cartOpen, setCartOpen, addItem, updateQuantity, removeItem, clearCart }),
    [items, count, subtotal, ready, cartOpen, addItem, updateQuantity, removeItem, clearCart]
  );

  return (
    <LocaleContext.Provider value={localeValue}>
      <ToastContext.Provider value={{ toast }}>
        <CartContext.Provider value={cartValue}>
          {children}
          <CartDrawer />
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[120] flex flex-col gap-2 w-[min(92vw,420px)] no-print" aria-live="polite">
            <AnimatePresence>
              {toasts.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  className="flex items-center gap-3 rounded-2xl border border-line bg-card/95 px-4 py-3 shadow-2xl backdrop-blur-xl text-sm"
                >
                  {item.kind === "success" && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                  {item.kind === "error" && <XCircle className="w-5 h-5 text-red-400 shrink-0" />}
                  {item.kind === "info" && <Info className="w-5 h-5 text-amber shrink-0" />}
                  <span className="leading-6">{item.message}</span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </CartContext.Provider>
      </ToastContext.Provider>
    </LocaleContext.Provider>
  );
}

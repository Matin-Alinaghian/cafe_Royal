"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity, Bell, CalendarDays, ExternalLink, Gift, LayoutDashboard, ListTree, LogOut, Menu, MessageSquareQuote,
  Package, ReceiptText, Settings2, ShoppingBag, TicketPercent, Users, UserSquare2, X, Armchair,
} from "lucide-react";
import { Logo } from "@/components/logo";
import type { AdminSession } from "@/lib/auth";

const NAV: { href: string; label: string; icon: typeof LayoutDashboard; perm: string; exact?: boolean }[] = [
  { href: "/admin", label: "داشبورد", icon: LayoutDashboard, perm: "dashboard.view", exact: true },
  { href: "/admin/orders", label: "سفارش‌ها", icon: ShoppingBag, perm: "orders.manage" },
  { href: "/admin/reservations", label: "رزروها", icon: CalendarDays, perm: "reservations.manage" },
  { href: "/admin/tables", label: "میزها و ساعات رزرو", icon: Armchair, perm: "reservations.manage" },
  { href: "/admin/products", label: "محصولات", icon: Package, perm: "products.manage" },
  { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: ListTree, perm: "categories.manage" },
  { href: "/admin/coupons", label: "کدهای تخفیف", icon: TicketPercent, perm: "coupons.manage" },
  { href: "/admin/gift-cards", label: "کارت‌های هدیه", icon: Gift, perm: "coupons.manage" },
  { href: "/admin/reviews", label: "نظرات مشتریان", icon: MessageSquareQuote, perm: "reviews.manage" },
  { href: "/admin/customers", label: "مشتریان", icon: Users, perm: "customers.view" },
  { href: "/admin/reports", label: "گزارش‌های فروش", icon: ReceiptText, perm: "reports.view" },
  { href: "/admin/cms", label: "مدیریت محتوا (CMS)", icon: Settings2, perm: "cms.manage" },
  { href: "/admin/admins", label: "مدیران و نقش‌ها", icon: UserSquare2, perm: "admins.manage" },
  { href: "/admin/activity", label: "گزارش فعالیت", icon: Activity, perm: "activity.view" },
];

const GROUPS: { title: string; perms: string[] }[] = [
  { title: "عمومی", perms: ["dashboard.view"] },
  { title: "فروش و سفارش‌ها", perms: ["orders.manage", "coupons.manage", "reports.view"] },
  { title: "رزرو", perms: ["reservations.manage"] },
  { title: "کاتالوگ و محتوا", perms: ["products.manage", "categories.manage", "cms.manage", "reviews.manage"] },
  { title: "مشتریان", perms: ["customers.view"] },
  { title: "مدیریت سیستم", perms: ["admins.manage", "activity.view"] },
];

export function AdminShell({ admin, notificationCount, children }: { admin: AdminSession; notificationCount: number; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifBusy, setNotifBusy] = useState(false);
  const can = (perm: string) => admin.permissions.includes("*") || admin.permissions.includes(perm);
  const items = NAV.filter((n) => can(n.perm));
  const current = items.find((n) => (n.exact ? pathname === n.href : pathname === n.href || pathname.startsWith(n.href + "/")));
  const grouped = GROUPS.map((g) => ({ ...g, items: items.filter((n) => g.perms.includes(n.perm)) })).filter((g) => g.items.length > 0);

  async function logout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }
  async function readNotifications() {
    setNotifBusy(true);
    try {
      await fetch("/api/admin/notifications", { method: "PATCH" });
      router.refresh();
    } finally {
      setNotifBusy(false);
    }
  }

  return (
    <div dir="rtl" className="min-h-screen bg-[radial-gradient(1000px_500px_at_100%_-10%,rgba(196,123,54,.10),transparent_60%)]">
      {open && <button aria-label="بستن منو" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/60 lg:hidden" />}
      <aside className={`fixed inset-y-0 right-0 z-50 w-[268px] border-l border-line bg-[#140b07]/95 backdrop-blur-xl flex flex-col transition-transform duration-300 lg:translate-x-0 ${open ? "translate-x-0" : "translate-x-full"}`}>
        <div className="h-[72px] px-5 flex items-center justify-between border-b border-line shrink-0">
          <Logo compact />
          <button onClick={() => setOpen(false)} className="lg:hidden text-muted hover:text-cream" aria-label="بستن"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-4 py-3 border-b border-line shrink-0">
          <p className="text-[10.5px] text-muted mb-1">وارد شده به عنوان</p>
          <p className="text-sm font-extrabold truncate">{admin.name}</p>
          <div className="flex items-center justify-between gap-2 mt-1">
            <span className="text-[11px] text-amber">{admin.roleNameFa}</span>
            <span className="text-[10px] text-muted truncate" dir="ltr">{admin.email}</span>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
          {grouped.map((g) => (
            <div key={g.title}>
              <p className="px-3 mb-1.5 text-[10.5px] font-bold text-muted/70 tracking-wide">{g.title}</p>
              <div className="space-y-0.5">
                {g.items.map(({ href, label, icon: Icon, exact }) => {
                  const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
                  return (
                    <Link key={href} href={href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition ${active ? "bg-amber/12 text-amber border border-amber/20" : "text-cream/70 hover:bg-white/[0.04] hover:text-cream border border-transparent"}`}>
                      <Icon className="w-[17px] h-[17px] shrink-0" />{label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="p-3 border-t border-line shrink-0 space-y-1">
          <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-cream/70 hover:bg-white/[0.04] hover:text-cream transition"><ExternalLink className="w-[17px] h-[17px]" />مشاهده سایت</Link>
          <button onClick={logout} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-red-300 hover:bg-red-400/10 transition"><LogOut className="w-[17px] h-[17px]" />خروج از پنل</button>
        </div>
      </aside>

      <div className="lg:mr-[268px] min-h-screen flex flex-col">
        <header className="sticky top-0 z-30 h-[64px] border-b border-line bg-[#100905]/85 backdrop-blur-xl flex items-center justify-between gap-3 px-4 md:px-7">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setOpen(true)} className="lg:hidden w-10 h-10 rounded-xl border border-line grid place-items-center text-cream/80" aria-label="باز کردن منو"><Menu className="w-5 h-5" /></button>
            <h1 className="text-[15px] font-extrabold truncate">{current?.label ?? "پنل مدیریت"}</h1>
          </div>
          <div className="flex items-center gap-2">
            <a href="/" target="_blank" className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-[11.5px] text-muted hover:text-amber hover:border-amber/40 transition"><ExternalLink className="w-3.5 h-3.5" />سایت</a>
            <button onClick={readNotifications} disabled={notifBusy || notificationCount === 0} title="اعلان‌های مدیریت" className="relative w-10 h-10 rounded-xl border border-line grid place-items-center text-cream/80 hover:text-amber hover:border-amber/40 transition disabled:opacity-50">
              <Bell className="w-[18px] h-[18px]" />
              {notificationCount > 0 && <span className="absolute -top-1.5 -left-1.5 min-w-5 h-5 px-1 rounded-full bg-amber text-espresso text-[10px] font-black grid place-items-center">{notificationCount.toLocaleString("fa-IR")}</span>}
            </button>
            <div className="flex items-center gap-2.5 rounded-xl border border-line ps-2 pe-3 py-1.5">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber to-caramel text-espresso grid place-items-center font-black text-sm">{admin.name.trim().charAt(0)}</span>
              <div className="hidden sm:block leading-tight"><p className="text-[12px] font-bold">{admin.name}</p><p className="text-[10px] text-muted">{admin.roleNameFa}</p></div>
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-7">{children}</main>
        <footer className="px-4 md:px-7 py-4 text-[11px] text-muted border-t border-line flex flex-wrap justify-between gap-2"><span>پنل مدیریت کافه رویال</span><span>تمام تغییرات در گزارش فعالیت ثبت می‌شود.</span></footer>
      </div>
    </div>
  );
}

export { AdminPageHeader, AdminCard, AdminStat, AdminEmpty } from "./ui";

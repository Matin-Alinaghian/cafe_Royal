"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CalendarDays, Check, Clock, Gift, Heart, Home, LogOut, MapPin, Package, Pencil, Plus, Star, Trash2, UserRound, X } from "lucide-react";
import { ProductCard, type ProductCardData } from "@/components/product-card";
import { useI18n, useToast } from "@/components/providers";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, RESERVATION_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatDate, formatPrice, formatTime } from "@/lib/utils";

type Tab = "overview" | "orders" | "reservations" | "addresses" | "favorites" | "loyalty" | "profile" | "notifications";
type AccountUser = { name: string; email: string; phone: string | null; loyaltyPoints: number; createdAt: string };
type AddressRow = { id: string; label: string; recipientName: string; phone: string; province: string; city: string; addressLine: string; postalCode: string | null; isDefault: boolean };
type OrderRow = { id: string; orderNumber: string; accessToken: string; status: string; paymentStatus: string; paymentMethod: string; fulfillment: string; total: number; createdAt: string; items: { id: string; nameFa: string; nameEn: string; quantity: number }[] };
type ReservationRow = { id: string; reservationNumber: string; date: string; timeSlot: string; partySize: number; status: string; specialRequests: string | null; table: { name: string } | null };
type TransactionRow = { id: string; points: number; type: string; reason: string | null; createdAt: string };
type NotificationRow = { id: string; titleFa: string; titleEn: string; bodyFa: string; bodyEn: string; link: string | null; isRead: boolean; createdAt: string };

const TABS: { id: Tab; icon: typeof Home; fa: string; en: string }[] = [
  { id: "overview", icon: Home, fa: "نمای کلی", en: "Overview" },
  { id: "orders", icon: Package, fa: "سفارش‌ها", en: "Orders" },
  { id: "reservations", icon: CalendarDays, fa: "رزروها", en: "Reservations" },
  { id: "addresses", icon: MapPin, fa: "آدرس‌ها", en: "Addresses" },
  { id: "favorites", icon: Heart, fa: "علاقه‌مندی‌ها", en: "Favorites" },
  { id: "loyalty", icon: Gift, fa: "باشگاه وفاداری", en: "Loyalty" },
  { id: "profile", icon: UserRound, fa: "اطلاعات حساب", en: "Profile" },
  { id: "notifications", icon: Bell, fa: "اعلان‌ها", en: "Notifications" },
];

function Badge({ label, color }: { label: string; color: string }) {
  const colors: Record<string, string> = {
    amber: "bg-amber/12 text-amber border-amber/25", green: "bg-emerald-400/10 text-emerald-300 border-emerald-400/25",
    red: "bg-red-400/10 text-red-300 border-red-400/25", blue: "bg-sky-400/10 text-sky-300 border-sky-400/25",
    gray: "bg-white/5 text-muted border-white/10", purple: "bg-purple-400/10 text-purple-300 border-purple-400/25",
    teal: "bg-teal-400/10 text-teal-300 border-teal-400/25", cyan: "bg-cyan-400/10 text-cyan-300 border-cyan-400/25",
  };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${colors[color] ?? colors.gray}`}>{label}</span>;
}

const emptyAddress = { label: "", recipientName: "", phone: "", province: "", city: "", addressLine: "", postalCode: "", isDefault: false };

export function AccountClient({ user, orders, reservations, addresses, favorites, transactions, notifications, initialTab }: {
  user: AccountUser; orders: OrderRow[]; reservations: ReservationRow[]; addresses: AddressRow[]; favorites: ProductCardData[]; transactions: TransactionRow[]; notifications: NotificationRow[]; initialTab: Tab;
}) {
  const { locale, t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const fa = locale === "fa";
  const [tab, setTab] = useState<Tab>(initialTab);
  const [addrForm, setAddrForm] = useState<(typeof emptyAddress & { id?: string }) | null>(null);
  const [addrBusy, setAddrBusy] = useState(false);
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone ?? "" });
  const [profileBusy, setProfileBusy] = useState(false);
  const [pwd, setPwd] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwdBusy, setPwdBusy] = useState(false);
  const [busyNotif, setBusyNotif] = useState(false);

  function changeTab(next: Tab) {
    setTab(next);
    router.replace(`/account?tab=${next}`, { scroll: false });
  }
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    toast(fa ? "از حساب خارج شدید." : "Signed out.");
    router.push("/");
    router.refresh();
  }
  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileBusy(true);
    try {
      const res = await fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      toast(t.account.saved);
      router.refresh();
    } catch (err) { toast(err instanceof Error ? err.message : t.common.error, "error"); } finally { setProfileBusy(false); }
  }
  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pwd.newPassword !== pwd.confirm) { toast(t.auth.passwordMismatch, "error"); return; }
    setPwdBusy(true);
    try {
      const res = await fetch("/api/account", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword: pwd.currentPassword, newPassword: pwd.newPassword }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      toast(t.account.passwordUpdated);
      setPwd({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) { toast(err instanceof Error ? err.message : t.common.error, "error"); } finally { setPwdBusy(false); }
  }
  async function saveAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!addrForm) return;
    setAddrBusy(true);
    try {
      const res = await fetch("/api/account/addresses", { method: addrForm.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(addrForm) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      toast(data.message || t.account.saved);
      setAddrForm(null);
      router.refresh();
    } catch (err) { toast(err instanceof Error ? err.message : t.common.error, "error"); } finally { setAddrBusy(false); }
  }
  async function deleteAddress(id: string) {
    if (!window.confirm(fa ? "این آدرس حذف شود؟" : "Delete this address?")) return;
    try {
      const res = await fetch("/api/account/addresses", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      toast(fa ? "آدرس حذف شد." : "Address removed.");
      router.refresh();
    } catch (err) { toast(err instanceof Error ? err.message : t.common.error, "error"); }
  }
  async function markAllRead() {
    setBusyNotif(true);
    try {
      const res = await fetch("/api/account/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (!res.ok) throw new Error(t.common.error);
      router.refresh();
    } catch (err) { toast(err instanceof Error ? err.message : t.common.error, "error"); } finally { setBusyNotif(false); }
  }

  const unread = notifications.filter((n) => !n.isRead).length;
  const upcoming = reservations.filter((r) => ["PENDING", "APPROVED"].includes(r.status) && new Date(r.date).getTime() >= Date.now() - 86400000);
  const statusLabel = (dict: Record<string, { fa: string; en: string; color: string }>, key: string) => ({ label: fa ? dict[key]?.fa ?? key : dict[key]?.en ?? key, color: dict[key]?.color ?? "gray" });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)] gap-6 items-start">
      <aside className="glass rounded-[26px] p-4 lg:sticky lg:top-[96px]">
        <div className="px-2 py-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-full bg-gradient-to-br from-amber to-caramel text-espresso grid place-items-center text-lg font-black">{user.name.trim().charAt(0)}</span>
            <div className="min-w-0"><p className="font-extrabold truncate">{user.name}</p><p className="text-[11px] text-muted truncate" dir="ltr">{user.email}</p></div>
          </div>
          <div className="mt-3 rounded-xl bg-amber/10 border border-amber/20 px-3 py-2 text-xs flex items-center justify-between"><span className="text-muted">{t.account.points}</span><span className="font-extrabold text-amber">{user.loyaltyPoints.toLocaleString(fa ? "fa-IR" : "en-US")}</span></div>
        </div>
        <div className="hairline my-2" />
        <nav className="flex lg:flex-col gap-1 overflow-x-auto no-scrollbar" aria-label={t.account.title}>
          {TABS.map(({ id, icon: Icon, fa: f, en }) => (
            <button key={id} onClick={() => changeTab(id)} className={`shrink-0 lg:w-full inline-flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition ${tab === id ? "bg-amber/12 text-amber" : "text-muted hover:text-cream hover:bg-white/5"}`}>
              <Icon className="w-4 h-4" />{fa ? f : en}
              {id === "notifications" && unread > 0 && <span className="ms-auto min-w-5 h-5 px-1 rounded-full bg-amber text-espresso text-[10px] font-black grid place-items-center">{unread.toLocaleString(fa ? "fa-IR" : "en-US")}</span>}
            </button>
          ))}
        </nav>
        <div className="hairline my-2 hidden lg:block" />
        <button onClick={logout} className="hidden lg:flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-red-300 hover:bg-red-400/10 transition"><LogOut className="w-4 h-4" />{t.account.logout}</button>
      </aside>

      <div className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div><h1 className="display text-2xl md:text-3xl">{t.account.title}</h1><p className="text-xs text-muted mt-1.5">{t.account.greeting.replace("{name}", user.name)} • {t.account.memberSince.replace("{date}", formatDate(user.createdAt, locale))}</p></div>
          <button onClick={logout} className="lg:hidden btn-ghost text-xs text-red-300"><LogOut className="w-4 h-4" />{t.account.logout}</button>
        </div>

        {tab === "overview" && (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {[{ label: t.account.orders, value: orders.length, icon: Package }, { label: t.account.reservations, value: reservations.length, icon: CalendarDays }, { label: t.account.points, value: user.loyaltyPoints, icon: Star }, { label: t.account.favorites, value: favorites.length, icon: Heart }].map(({ label, value, icon: Icon }) => (
                <div key={label} className="rounded-2xl border border-line bg-white/[0.03] p-4">
                  <div className="flex items-center justify-between"><span className="text-xs text-muted">{label}</span><Icon className="w-4 h-4 text-amber" /></div>
                  <p className="text-2xl font-black mt-2">{value.toLocaleString(fa ? "fa-IR" : "en-US")}</p>
                </div>
              ))}
            </div>
            <section className="rounded-[26px] border border-line bg-white/[0.03] p-5">
              <div className="flex items-center justify-between mb-4"><h2 className="font-extrabold">{t.account.recentOrders}</h2><button onClick={() => changeTab("orders")} className="text-xs text-amber hover:underline">{t.common.viewAll}</button></div>
              {orders.length === 0 ? <Empty text={t.account.noOrdersText} /> : <div className="space-y-2.5">{orders.slice(0, 3).map((o) => <OrderLine key={o.id} order={o} locale={locale} t={t} badge={statusLabel(ORDER_STATUS_LABELS, o.status)} payBadge={statusLabel(PAYMENT_STATUS_LABELS, o.paymentStatus)} />)}</div>}
            </section>
            <section className="rounded-[26px] border border-line bg-white/[0.03] p-5">
              <div className="flex items-center justify-between mb-4"><h2 className="font-extrabold">{t.account.reservations}</h2><Link href="/reservations" className="btn-ghost text-xs text-amber px-2"><Plus className="w-4 h-4" />{t.account.newReservation}</Link></div>
              {upcoming.length === 0 ? <Empty text={t.account.noReservationsText} /> : <div className="space-y-2.5">{upcoming.slice(0, 3).map((r) => <ReservationLine key={r.id} r={r} locale={locale} badge={statusLabel(RESERVATION_STATUS_LABELS, r.status)} />)}</div>}
            </section>
          </div>
        )}

        {tab === "orders" && (
          <section className="rounded-[26px] border border-line bg-white/[0.03] p-5">
            <h2 className="font-extrabold mb-4">{t.account.orders}</h2>
            {orders.length === 0 ? <Empty text={t.account.noOrdersText} action={<Link href="/menu" className="btn-primary mt-4">{t.account.browseMenu}</Link>} /> : <div className="space-y-3">{orders.map((o) => <OrderLine key={o.id} order={o} locale={locale} t={t} badge={statusLabel(ORDER_STATUS_LABELS, o.status)} payBadge={statusLabel(PAYMENT_STATUS_LABELS, o.paymentStatus)} />)}</div>}
          </section>
        )}

        {tab === "reservations" && (
          <section className="rounded-[26px] border border-line bg-white/[0.03] p-5">
            <div className="flex items-center justify-between mb-4"><h2 className="font-extrabold">{t.account.reservations}</h2><Link href="/reservations" className="btn-primary text-xs px-4 py-2"><Plus className="w-4 h-4" />{t.account.newReservation}</Link></div>
            {reservations.length === 0 ? <Empty text={t.account.noReservationsText} /> : <div className="space-y-3">{reservations.map((r) => <ReservationLine key={r.id} r={r} locale={locale} badge={statusLabel(RESERVATION_STATUS_LABELS, r.status)} />)}</div>}
          </section>
        )}

        {tab === "addresses" && (
          <section className="rounded-[26px] border border-line bg-white/[0.03] p-5">
            <div className="flex items-center justify-between mb-4"><h2 className="font-extrabold">{t.account.addresses}</h2>{!addrForm && <button onClick={() => setAddrForm({ ...emptyAddress, recipientName: user.name, phone: user.phone ?? "" })} className="btn-primary text-xs px-4 py-2"><Plus className="w-4 h-4" />{t.account.addAddress}</button>}</div>
            {addrForm && (
              <form onSubmit={saveAddress} className="mb-5 rounded-2xl border border-amber/25 bg-amber/[0.04] p-4 space-y-4">
                <div className="flex items-center justify-between"><p className="text-sm font-bold">{addrForm.id ? t.common.edit : t.account.addAddress}</p><button type="button" onClick={() => setAddrForm(null)} aria-label={t.common.close}><X className="w-4 h-4 text-muted" /></button></div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><label className="label">{t.account.label} *</label><input required className="input" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} placeholder={fa ? "خانه، محل کار..." : "Home, Work..."} /></div>
                  <div><label className="label">{t.account.recipient} *</label><input required className="input" value={addrForm.recipientName} onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })} /></div>
                  <div><label className="label">{t.account.phone} *</label><input required className="input text-start" dir="ltr" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} placeholder="09121234567" /></div>
                  <div><label className="label">{t.checkout.postal}</label><input className="input text-start" dir="ltr" value={addrForm.postalCode} onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })} /></div>
                  <div><label className="label">{t.checkout.province} *</label><input required className="input" value={addrForm.province} onChange={(e) => setAddrForm({ ...addrForm, province: e.target.value })} /></div>
                  <div><label className="label">{t.checkout.city} *</label><input required className="input" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} /></div>
                  <div className="sm:col-span-2"><label className="label">{t.checkout.address} *</label><textarea required rows={2} className="input resize-none" value={addrForm.addressLine} onChange={(e) => setAddrForm({ ...addrForm, addressLine: e.target.value })} /></div>
                </div>
                <label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" className="accent-[var(--amber)]" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} />{t.account.setDefault}</label>
                <div className="flex gap-2"><button type="submit" disabled={addrBusy} className="btn-primary text-sm py-2.5">{addrBusy ? t.common.loading : t.account.saveAddress}</button><button type="button" onClick={() => setAddrForm(null)} className="btn-outline text-sm py-2.5">{t.common.cancel}</button></div>
              </form>
            )}
            {addresses.length === 0 ? <Empty text={t.account.noAddresses} /> : (
              <div className="grid sm:grid-cols-2 gap-3">
                {addresses.map((a) => (
                  <article key={a.id} className={`rounded-2xl border p-4 ${a.isDefault ? "border-amber/35 bg-amber/[0.04]" : "border-line bg-black/15"}`}>
                    <div className="flex items-center justify-between gap-2 mb-2"><p className="text-sm font-extrabold flex items-center gap-2"><MapPin className="w-4 h-4 text-amber" />{a.label}{a.isDefault && <span className="rounded-full bg-amber/15 text-amber px-2 py-0.5 text-[10px]">{t.account.default}</span>}</p></div>
                    <p className="text-[12.5px] text-cream/80 leading-7">{a.province}، {a.city}، {a.addressLine}</p>
                    <p className="text-[11.5px] text-muted mt-1">{a.recipientName} • <span dir="ltr">{a.phone}</span>{a.postalCode ? ` • ${a.postalCode}` : ""}</p>
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => setAddrForm({ id: a.id, label: a.label, recipientName: a.recipientName, phone: a.phone, province: a.province, city: a.city, addressLine: a.addressLine, postalCode: a.postalCode ?? "", isDefault: a.isDefault })} className="btn-ghost text-xs px-2.5 py-1.5"><Pencil className="w-3.5 h-3.5" />{t.common.edit}</button>
                      <button onClick={() => deleteAddress(a.id)} className="btn-ghost text-xs px-2.5 py-1.5 text-red-300"><Trash2 className="w-3.5 h-3.5" />{t.common.delete}</button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "favorites" && (
          <section>
            {favorites.length === 0 ? <div className="rounded-[26px] border border-line bg-white/[0.03]"><Empty text={t.account.noFavoritesText} title={t.account.noFavorites} action={<Link href="/menu" className="btn-primary mt-4">{t.account.browseMenu}</Link>} /></div> : (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{favorites.map((p) => <ProductCard key={p.id} product={p} isFavorite className="h-full" />)}</div>
            )}
          </section>
        )}

        {tab === "loyalty" && (
          <div className="space-y-5">
            <section className="rounded-[26px] border border-amber/25 bg-gradient-to-br from-tone1 to-espresso p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div><p className="text-xs text-muted">{t.account.loyaltyTitle}</p><p className="text-4xl font-black text-amber mt-1">{user.loyaltyPoints.toLocaleString(fa ? "fa-IR" : "en-US")} <span className="text-sm font-bold text-cream/70">{t.account.points}</span></p><p className="text-xs text-muted mt-1.5">{t.account.pointsValue.replace("{amount}", formatPrice(user.loyaltyPoints * 1000, locale))}</p></div>
                <span className="w-16 h-16 rounded-2xl bg-amber/10 border border-amber/25 text-amber grid place-items-center"><Gift className="w-8 h-8" /></span>
              </div>
              <p className="text-[12px] text-muted leading-7 mt-4">{t.account.loyaltyText}</p>
            </section>
            <section className="rounded-[26px] border border-line bg-white/[0.03] p-5">
              <h2 className="font-extrabold mb-4">{t.account.transactions}</h2>
              {transactions.length === 0 ? <Empty text={t.account.noTransactions} /> : (
                <ul className="space-y-2.5">
                  {transactions.map((tr) => (
                    <li key={tr.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-black/15 px-4 py-3">
                      <div><p className="text-[13px] font-bold">{tr.reason || tr.type}</p><p className="text-[11px] text-muted mt-0.5">{formatDate(tr.createdAt, locale, true)}</p></div>
                      <span className={`font-black text-sm ${tr.points >= 0 ? "text-emerald-300" : "text-amber"}`}>{tr.points > 0 ? "+" : ""}{tr.points.toLocaleString(fa ? "fa-IR" : "en-US")}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {tab === "profile" && (
          <div className="grid lg:grid-cols-2 gap-5">
            <form onSubmit={saveProfile} className="rounded-[26px] border border-line bg-white/[0.03] p-5">
              <h2 className="font-extrabold">{t.account.profileTitle}</h2><p className="text-xs text-muted mt-1 mb-4">{t.account.profileSubtitle}</p>
              <div className="space-y-4">
                <div><label htmlFor="acc-name" className="label">{t.auth.name}</label><input id="acc-name" required minLength={2} className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
                <div><label htmlFor="acc-phone" className="label">{t.auth.phone}</label><input id="acc-phone" className="input text-start" dir="ltr" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="09121234567" /></div>
                <div><label className="label">{t.auth.email}</label><input className="input text-start opacity-60" dir="ltr" value={user.email} disabled /></div>
              </div>
              <button type="submit" disabled={profileBusy} className="btn-primary mt-5">{profileBusy ? t.common.loading : t.account.saveProfile}</button>
            </form>
            <form onSubmit={changePassword} className="rounded-[26px] border border-line bg-white/[0.03] p-5">
              <h2 className="font-extrabold mb-4">{t.account.changePassword}</h2>
              <div className="space-y-4">
                <div><label htmlFor="acc-cur" className="label">{t.account.currentPassword}</label><input id="acc-cur" type="password" required className="input" value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} autoComplete="current-password" /></div>
                <div><label htmlFor="acc-new" className="label">{t.account.newPassword}</label><input id="acc-new" type="password" required className="input" value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} autoComplete="new-password" /><p className="text-[11px] text-muted mt-1.5">{t.auth.passwordHint}</p></div>
                <div><label htmlFor="acc-conf" className="label">{t.auth.confirmPassword}</label><input id="acc-conf" type="password" required className="input" value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} autoComplete="new-password" /></div>
              </div>
              <button type="submit" disabled={pwdBusy} className="btn-outline mt-5">{pwdBusy ? t.common.loading : t.account.updatePassword}</button>
            </form>
          </div>
        )}

        {tab === "notifications" && (
          <section className="rounded-[26px] border border-line bg-white/[0.03] p-5">
            <div className="flex items-center justify-between mb-4"><h2 className="font-extrabold">{t.account.notifications}</h2>{unread > 0 && <button onClick={markAllRead} disabled={busyNotif} className="btn-ghost text-xs text-amber"><Check className="w-4 h-4" />{t.account.markAllRead}</button>}</div>
            {notifications.length === 0 ? <Empty text={t.account.noNotifications} /> : (
              <ul className="space-y-2.5">
                {notifications.map((n) => (
                  <li key={n.id} className={`rounded-2xl border p-4 ${n.isRead ? "border-line bg-black/10" : "border-amber/25 bg-amber/[0.05]"}`}>
                    <div className="flex items-start gap-3">
                      <span className={`w-2 h-2 rounded-full mt-2 shrink-0 ${n.isRead ? "bg-white/15" : "bg-amber"}`} />
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold">{fa ? n.titleFa : n.titleEn}</p>
                        <p className="text-[12px] text-muted leading-7 mt-1">{fa ? n.bodyFa : n.bodyEn}</p>
                        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-muted"><span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" />{formatDate(n.createdAt, locale, true)}</span>{n.link && <Link href={n.link} className="text-amber hover:underline">{t.common.more}</Link>}</div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function Empty({ text, title, action }: { text: string; title?: string; action?: React.ReactNode }) {
  return <div className="py-10 text-center"><p className="text-2xl mb-2">☕</p>{title && <p className="font-bold">{title}</p>}<p className="text-sm text-muted leading-7 mt-1">{text}</p>{action}</div>;
}

function OrderLine({ order, locale, t, badge, payBadge }: { order: OrderRow; locale: "fa" | "en"; t: ReturnType<typeof useI18n>["t"]; badge: { label: string; color: string }; payBadge: { label: string; color: string } }) {
  const fa = locale === "fa";
  return (
    <div className="rounded-2xl border border-line bg-black/15 p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2"><span className="font-extrabold text-sm" dir="ltr">{order.orderNumber}</span><Badge label={badge.label} color={badge.color} /><Badge label={payBadge.label} color={payBadge.color} /></div>
        <p className="text-[11.5px] text-muted mt-1.5">{formatDate(order.createdAt, locale, true)} • {order.items.map((i) => `${fa ? i.nameFa : i.nameEn} ×${i.quantity}`).join("، ")}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm font-extrabold text-amber whitespace-nowrap">{formatPrice(order.total, locale)}</span>
        <Link href={`/order/${order.orderNumber}?key=${order.accessToken}`} className="btn-outline text-xs px-3.5 py-2">{t.account.viewOrder}</Link>
      </div>
    </div>
  );
}

function ReservationLine({ r, locale, badge }: { r: ReservationRow; locale: "fa" | "en"; badge: { label: string; color: string } }) {
  const fa = locale === "fa";
  return (
    <div className="rounded-2xl border border-line bg-black/15 p-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="flex flex-wrap items-center gap-2"><span className="font-extrabold text-sm" dir="ltr">{r.reservationNumber}</span><Badge label={badge.label} color={badge.color} /></div>
        <p className="text-[12px] text-muted mt-1.5">{formatDate(r.date, locale)} • {formatTime(r.timeSlot, locale)} • {r.partySize.toLocaleString(fa ? "fa-IR" : "en-US")} {fa ? "نفر" : "guests"}{r.table ? ` • ${r.table.name}` : ""}</p>
        {r.specialRequests && <p className="text-[11px] text-muted/80 mt-1">{r.specialRequests}</p>}
      </div>
    </div>
  );
}

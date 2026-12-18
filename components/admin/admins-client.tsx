"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Pencil, Plus, Save, ShieldCheck, Trash2, UserPlus, Users, X } from "lucide-react";
import { useToast } from "@/components/providers";
import { AdminCard, AdminEmpty } from "@/components/admin/admin-shell";

export type AdminRow = { id: string; name: string; email: string; phone: string; roleId: string; roleCode: string; roleNameFa: string; isActive: boolean; lastLoginAt: string | null; createdAt: string };
export type RoleRow = { id: string; code: string; nameFa: string; nameEn: string; description: string; permissions: string[] };
type Perm = { code: string; group: string; labelFa: string };
type FormState = { id?: string; name: string; email: string; phone: string; roleId: string; password: string; isActive: boolean };

function permBadge(p: string, perm: Perm | undefined) {
  return <span key={p} className="inline-flex rounded-lg border border-line bg-black/20 px-2.5 py-1 text-[10.5px] text-cream/75">{perm?.labelFa ?? p}</span>;
}

export function AdminsClient({ admins, roles: rolesProp, permissions, currentAdminId }: { admins: AdminRow[]; roles: RoleRow[]; permissions: Perm[]; currentAdminId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = useState<"admins" | "roles">("admins");
  const [roles, setRoles] = useState<RoleRow[]>(rolesProp);
  const [form, setForm] = useState<FormState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [roleBusy, setRoleBusy] = useState<string | null>(null);
  const [expandedRole, setExpandedRole] = useState<string | null>(null);
  const defaultRoleId = roles.find((r) => r.code === "ORDER_MANAGER")?.id ?? roles[0]?.id ?? "";
  const groups = Array.from(new Set(permissions.map((p) => p.group)));

  async function saveAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!form || busy) return;
    setBusy(true); setError("");
    try {
      const payload = { ...(form.id ? { id: form.id } : {}), name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() || null, roleId: form.roleId, isActive: form.isActive, ...(form.password ? { password: form.password } : {}) };
      const res = await fetch("/api/admin/admins", { method: form.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ذخیره حساب مدیر انجام نشد.");
      toast(form.id ? "حساب مدیر ویرایش شد." : "حساب مدیر جدید ساخته شد.");
      setForm(null); router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "ذخیره حساب مدیر انجام نشد."); } finally { setBusy(false); }
  }
  function toggleRolePerm(roleId: string, code: string) {
    setRoles((prev) => prev.map((r) => r.id === roleId ? { ...r, permissions: r.permissions.includes(code) ? r.permissions.filter((p) => p !== code) : [...r.permissions, code] } : r));
  }
  async function saveRole(role: RoleRow) {
    setRoleBusy(role.id);
    try {
      const res = await fetch("/api/admin/admins", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roleId: role.id, permissions: role.permissions }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ذخیره دسترسی‌های نقش انجام نشد.");
      toast(`دسترسی‌های نقش «${role.nameFa}» ذخیره شد.`);
      router.refresh();
    } catch (err) { toast(err instanceof Error ? err.message : "ذخیره دسترسی‌های نقش انجام نشد.", "error"); } finally { setRoleBusy(null); }
  }

  return (
    <div className="space-y-5">
      <div className="inline-flex rounded-2xl border border-line bg-white/[0.025] p-1.5">
        <button onClick={() => setTab("admins")} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12.5px] font-bold transition ${tab === "admins" ? "bg-amber/12 text-amber" : "text-muted hover:text-cream"}`}><Users className="w-4 h-4" />حساب‌های مدیریت ({admins.length.toLocaleString("fa-IR")})</button>
        <button onClick={() => setTab("roles")} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12.5px] font-bold transition ${tab === "roles" ? "bg-amber/12 text-amber" : "text-muted hover:text-cream"}`}><ShieldCheck className="w-4 h-4" />نقش‌ها و دسترسی‌ها ({roles.length.toLocaleString("fa-IR")})</button>
      </div>

      {tab === "admins" && (
        <div className="space-y-4">
          {!form && <div><button onClick={() => { setError(""); setForm({ name: "", email: "", phone: "", roleId: defaultRoleId, password: "", isActive: true }); }} className="btn-primary text-xs px-4 py-2.5"><UserPlus className="w-4 h-4" />افزودن مدیر جدید</button></div>}
          {form && (
            <form onSubmit={saveAdmin} className="rounded-2xl border border-amber/25 bg-amber/[0.04] p-5 space-y-4">
              <div className="flex items-center justify-between"><h3 className="font-extrabold text-sm">{form.id ? "ویرایش حساب مدیر" : "ایجاد حساب مدیر جدید"}</h3><button type="button" onClick={() => setForm(null)} aria-label="بستن"><X className="w-4 h-4 text-muted" /></button></div>
              {error && <div className="rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-2.5 text-xs text-red-200">{error}</div>}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div><label className="label">نام و نام خانوادگی *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></div>
                <div><label className="label">ایمیل *</label><input type="email" required dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input text-start" /></div>
                <div><label className="label">موبایل</label><input dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input text-start" placeholder="09121234567" /></div>
                <div><label className="label">نقش *</label><select required value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })} className="input">{roles.map((r) => <option key={r.id} value={r.id}>{r.nameFa} — {r.nameEn}</option>)}</select></div>
                <div><label className="label">{form.id ? "رمز عبور جدید (اختیاری)" : "رمز عبور *"}</label><input type="password" required={!form.id} minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input text-start" dir="ltr" autoComplete="new-password" placeholder={form.id ? "خالی = بدون تغییر" : "حداقل ۸ کاراکتر شامل حرف و عدد"} /></div>
                <label className="flex items-center gap-2 text-xs text-muted pt-6"><input type="checkbox" className="accent-[var(--amber)]" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />حساب فعال باشد</label>
              </div>
              <div className="flex gap-2"><button type="submit" disabled={busy} className="btn-primary text-sm py-2.5 px-6">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}{busy ? "در حال ذخیره..." : "ذخیره حساب"}</button><button type="button" onClick={() => setForm(null)} className="btn-outline text-sm py-2.5">انصراف</button></div>
            </form>
          )}
          <AdminCard className="overflow-hidden">
            {admins.length === 0 ? <AdminEmpty title="مدیری ثبت نشده است" /> : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr><th>مدیر</th><th>نقش</th><th>موبایل</th><th>آخرین ورود</th><th>وضعیت</th><th className="text-end">عملیات</th></tr></thead>
                  <tbody>
                    {admins.map((a) => (
                      <tr key={a.id}>
                        <td><p className="font-bold">{a.name}{a.id === currentAdminId && <span className="ms-2 text-[10px] text-amber">(شما)</span>}</p><p className="text-[10.5px] text-muted mt-0.5" dir="ltr">{a.email}</p></td>
                        <td><span className="inline-flex rounded-full border border-amber/25 bg-amber/10 text-amber px-2.5 py-1 text-[10.5px] font-bold">{a.roleNameFa}</span></td>
                        <td className="text-[11.5px]" dir="ltr">{a.phone || "—"}</td>
                        <td className="text-[11px] text-muted whitespace-nowrap">{a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleString("fa-IR", { dateStyle: "short", timeStyle: "short" }) : "هنوز وارد نشده"}</td>
                        <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${a.isActive ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : "border-red-400/25 bg-red-400/10 text-red-300"}`}>{a.isActive ? "فعال" : "غیرفعال"}</span></td>
                        <td><div className="flex justify-end"><button onClick={() => { setError(""); setForm({ id: a.id, name: a.name, email: a.email, phone: a.phone, roleId: a.roleId, password: "", isActive: a.isActive }); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="btn-ghost text-[11.5px] px-3 py-1.5 text-amber"><Pencil className="w-3.5 h-3.5" />ویرایش</button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </AdminCard>
          <p className="text-[11px] text-muted leading-6">رمز عبور باید حداقل ۸ کاراکتر و شامل حرف و عدد باشد. نمی‌توانید حساب خودتان را غیرفعال کنید یا نقش آن را تغییر دهید. حداقل یک مدیر ارشد فعال همیشه باقی می‌ماند.</p>
        </div>
      )}

      {tab === "roles" && (
        <div className="space-y-3">
          {roles.map((role) => {
            const isSuper = role.code === "SUPER_ADMIN";
            const open = expandedRole === role.id;
            return (
              <div key={role.id} className="rounded-2xl border border-line bg-white/[0.025] overflow-hidden">
                <button onClick={() => setExpandedRole(open ? null : role.id)} className="w-full flex flex-wrap items-center justify-between gap-3 p-4 md:p-5 text-start hover:bg-white/[0.02] transition">
                  <div><p className="font-extrabold text-sm flex items-center gap-2">{isSuper ? <KeyRound className="w-4 h-4 text-amber" /> : <ShieldCheck className="w-4 h-4 text-amber" />}{role.nameFa} <span className="text-[10.5px] text-muted font-normal" dir="ltr">{role.nameEn}</span></p><p className="text-[11.5px] text-muted mt-1">{role.description}</p></div>
                  <div className="flex flex-wrap items-center gap-1.5">{isSuper ? <span className="rounded-full border border-amber/30 bg-amber/10 text-amber px-2.5 py-1 text-[10.5px] font-bold">دسترسی کامل به همه بخش‌ها</span> : role.permissions.slice(0, 4).map((p) => permBadge(p, permissions.find((x) => x.code === p)))}{!isSuper && role.permissions.length > 4 && <span className="text-[10.5px] text-muted">+{(role.permissions.length - 4).toLocaleString("fa-IR")} مورد</span>}<span className="text-[10.5px] text-amber ms-2">{open ? "بستن ▲" : "مدیریت دسترسی‌ها ▼"}</span></div>
                </button>
                {open && (
                  <div className="border-t border-line p-4 md:p-5">
                    {isSuper ? <p className="text-xs text-muted leading-7">نقش مدیر ارشد به تمام بخش‌های پنل دسترسی دارد و دسترسی‌های آن قابل تغییر نیست.</p> : (
                      <>
                        <div className="space-y-4">
                          {groups.map((g) => (
                            <div key={g}><p className="text-[11px] font-bold text-muted mb-2">{g === "dashboard" ? "عمومی" : g === "catalog" ? "کاتالوگ" : g === "sales" ? "فروش" : g === "reservations" ? "رزرو" : g === "content" ? "محتوا" : g === "customers" ? "مشتریان" : "مدیریت سیستم"}</p>
                              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">{permissions.filter((p) => p.group === g).map((p) => (
                                <label key={p.code} className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[12px] cursor-pointer transition ${role.permissions.includes(p.code) ? "border-amber/30 bg-amber/[0.07] text-cream" : "border-line text-muted hover:text-cream"}`}><input type="checkbox" className="accent-[var(--amber)]" checked={role.permissions.includes(p.code)} onChange={() => toggleRolePerm(role.id, p.code)} />{p.labelFa}</label>
                              ))}</div>
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center gap-3 mt-5"><button onClick={() => saveRole(role)} disabled={roleBusy === role.id} className="btn-primary text-sm py-2.5 px-6">{roleBusy === role.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}{roleBusy === role.id ? "در حال ذخیره..." : "ذخیره دسترسی‌های نقش"}</button><button onClick={() => setRoles(rolesProp)} className="btn-ghost text-xs"><Trash2 className="w-3.5 h-3.5" />بازنشانی به آخرین ذخیره</button></div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

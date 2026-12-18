import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminCard, AdminEmpty, AdminPageHeader } from "@/components/admin/ui";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "گزارش فعالیت" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const ACTION_LABELS: Record<string, string> = { LOGIN: "ورود", CREATE: "ایجاد", UPDATE: "ویرایش", DELETE: "حذف", STATUS: "تغییر وضعیت", PAYMENT: "تغییر پرداخت", EXPORT: "خروجی گزارش" };
const ENTITY_LABELS: Record<string, string> = { auth: "ورود مدیر", product: "محصول", category: "دسته‌بندی", order: "سفارش", reservation: "رزرو", table: "میز", "reservation-settings": "تنظیمات رزرو", "cms-setting": "تنظیمات سایت", "cms-page": "صفحه سایت", banners: "بنرها", navigation: "منوی سایت", "social-links": "شبکه‌های اجتماعی", coupon: "کد تخفیف", "gift-card": "کارت هدیه", review: "نظر", admin: "مدیر", "role-permissions": "دسترسی نقش", report: "گزارش" };

export default async function AdminActivityPage({ searchParams }: { searchParams: SP }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "activity.view")) return <AdminAccessDenied />;
  const sp = await searchParams;
  const entity = (Array.isArray(sp.entity) ? sp.entity[0] : sp.entity) || "";
  const page = Math.max(1, parseInt((Array.isArray(sp.page) ? sp.page[0] : sp.page) || "1", 10) || 1);
  const perPage = 40;
  const where = entity ? { entity } : {};
  const [total, logs, entities] = await Promise.all([
    prisma.activityLog.count({ where }),
    prisma.activityLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * perPage, take: perPage, include: { admin: { select: { name: true, email: true, role: { select: { nameFa: true } } } } } }),
    prisma.activityLog.groupBy({ by: ["entity"], _count: true, orderBy: { _count: { entity: "desc" } }, take: 12 }),
  ]);
  const pages = Math.max(1, Math.ceil(total / perPage));
  const qs = (p: number) => { const s = new URLSearchParams(); if (entity) s.set("entity", entity); s.set("page", String(p)); return `/admin/activity?${s.toString()}`; };
  return (
    <div>
      <AdminPageHeader title="گزارش فعالیت مدیران" subtitle={`${total.toLocaleString("fa-IR")} رویداد ثبت‌شده — همه اقدامات مدیریتی به صورت خودکار ثبت می‌شوند.`} />
      <div className="flex flex-wrap gap-2 mb-5 text-[11.5px]">
        <Link href="/admin/activity" className={`rounded-full border px-3.5 py-1.5 transition ${!entity ? "border-amber/40 bg-amber/10 text-amber" : "border-line text-muted hover:text-cream"}`}>همه</Link>
        {entities.map((e) => <Link key={e.entity} href={`/admin/activity?entity=${encodeURIComponent(e.entity)}`} className={`rounded-full border px-3.5 py-1.5 transition ${entity === e.entity ? "border-amber/40 bg-amber/10 text-amber" : "border-line text-muted hover:text-cream"}`}>{ENTITY_LABELS[e.entity] ?? e.entity} ({e._count.toLocaleString("fa-IR")})</Link>)}
      </div>
      <AdminCard className="overflow-hidden">
        {logs.length === 0 ? <AdminEmpty title="رویدادی ثبت نشده است" /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>زمان</th><th>مدیر</th><th>اقدام</th><th>بخش</th><th>شناسه</th><th>جزئیات</th><th>IP</th></tr></thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="text-[11px] text-muted whitespace-nowrap">{formatDate(l.createdAt, "fa", true)}</td>
                    <td><p className="font-bold text-[12.5px] whitespace-nowrap">{l.admin?.name ?? "سیستم"}</p>{l.admin && <p className="text-[10px] text-muted mt-0.5">{l.admin.role.nameFa} · <span dir="ltr">{l.admin.email}</span></p>}</td>
                    <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-bold whitespace-nowrap ${l.action === "DELETE" ? "border-red-400/25 bg-red-400/10 text-red-300" : l.action === "CREATE" ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : "border-amber/25 bg-amber/10 text-amber"}`}>{ACTION_LABELS[l.action] ?? l.action}</span></td>
                    <td className="text-[12px] whitespace-nowrap">{ENTITY_LABELS[l.entity] ?? l.entity}</td>
                    <td className="text-[10.5px] text-muted font-mono max-w-[140px] truncate" dir="ltr">{l.entityId ?? "—"}</td>
                    <td className="text-[10.5px] text-muted max-w-[260px]"><span className="block truncate" dir="ltr" title={l.details ? JSON.stringify(l.details) : ""}>{l.details ? JSON.stringify(l.details) : "—"}</span></td>
                    <td className="text-[10.5px] text-muted font-mono" dir="ltr">{l.ip ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
      {pages > 1 && <div className="flex items-center justify-center gap-2 mt-5">{Array.from({ length: pages }, (_, i) => i + 1).map((p) => <Link key={p} href={qs(p)} className={`w-9 h-9 rounded-xl border grid place-items-center text-xs font-bold ${p === page ? "border-amber bg-amber/12 text-amber" : "border-line text-muted hover:text-cream"}`}>{p.toLocaleString("fa-IR")}</Link>)}</div>}
    </div>
  );
}

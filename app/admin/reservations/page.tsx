import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Search } from "lucide-react";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminCard, AdminPageHeader } from "@/components/admin/ui";
import { ReservationsClient, type AdminReservationRow } from "@/components/admin/reservations-actions";
import { RESERVATION_STATUS_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata = { title: "رزروها" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";
function localDate(d: Date) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }

export default async function AdminReservationsPage({ searchParams }: { searchParams: SP }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "reservations.manage")) return <AdminAccessDenied />;
  const sp = await searchParams;
  const now = new Date();
  const today = localDate(now);
  const tomorrow = localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const date = one(sp.date); const status = one(sp.status); const q = one(sp.q).trim();

  const dayStart = date ? new Date(`${date}T00:00:00`) : null;
  const dayEnd = dayStart ? new Date(dayStart.getTime() + 86400000) : null;
  const where = {
    ...(dayStart && dayEnd ? { date: { gte: dayStart, lt: dayEnd } } : {}),
    ...(status ? { status: status as never } : {}),
    ...(q ? { OR: [{ customerName: { contains: q, mode: "insensitive" as const } }, { customerPhone: { contains: q } }, { reservationNumber: { contains: q, mode: "insensitive" as const } }] } : {}),
  };
  const [reservations, pendingTotal, todayCount, upcomingCount] = await Promise.all([
    prisma.reservation.findMany({ where, orderBy: [{ date: "desc" }, { timeSlot: "asc" }], take: 100, include: { table: { select: { name: true } } } }),
    prisma.reservation.count({ where: { status: "PENDING" } }),
    prisma.reservation.count({ where: { date: { gte: new Date(`${today}T00:00:00`), lt: new Date(new Date(`${today}T00:00:00`).getTime() + 86400000) } } }),
    prisma.reservation.count({ where: { date: { gte: new Date(`${today}T00:00:00`) }, status: { in: ["PENDING", "APPROVED"] } } }),
  ]);
  const rows: AdminReservationRow[] = reservations.map((r) => ({ id: r.id, reservationNumber: r.reservationNumber, customerName: r.customerName, customerPhone: r.customerPhone, customerEmail: r.customerEmail, date: localDate(r.date), timeSlot: r.timeSlot, partySize: r.partySize, status: r.status, specialRequests: r.specialRequests, tableName: r.table?.name ?? null, createdAt: r.createdAt.toISOString() }));

  return (
    <div>
      <AdminPageHeader title="مدیریت رزروها" subtitle={`${upcomingCount.toLocaleString("fa-IR")} رزرو فعال پیش رو — ${pendingTotal.toLocaleString("fa-IR")} رزرو در انتظار تایید`}>
        <span className="inline-flex items-center gap-2 rounded-xl border border-line bg-white/[0.03] px-4 py-2.5 text-xs"><CalendarDays className="w-4 h-4 text-amber" />رزروهای امروز: <b className="text-amber">{todayCount.toLocaleString("fa-IR")}</b></span>
      </AdminPageHeader>

      <form action="/admin/reservations" className="rounded-2xl border border-line bg-white/[0.025] p-4 mb-4 grid grid-cols-1 md:grid-cols-[170px_180px_1fr_auto] gap-3 items-end">
        <div><label className="label text-[11.5px]">تاریخ (میلادی)</label><input type="date" name="date" defaultValue={date} className="input text-start" dir="ltr" /></div>
        <div><label className="label text-[11.5px]">وضعیت</label><select name="status" defaultValue={status} className="input"><option value="">همه</option>{Object.entries(RESERVATION_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v.fa}</option>)}</select></div>
        <div><label className="label text-[11.5px]">جستجو (نام، موبایل یا شماره رزرو)</label><div className="relative"><Search className="w-4 h-4 text-muted absolute right-3 top-1/2 -translate-y-1/2" /><input name="q" defaultValue={q} className="input input-icon-start" placeholder="مثلاً سارا یا 0912..." /></div></div>
        <button className="btn-outline text-sm py-2.5">اعمال فیلتر</button>
      </form>
      <div className="flex flex-wrap items-center gap-2 mb-5 text-[11.5px]">
        <span className="text-muted">میان‌برها:</span>
        <Link href="/admin/reservations" className={`rounded-full border px-3 py-1.5 transition ${!date && !status ? "border-amber/40 bg-amber/10 text-amber" : "border-line text-muted hover:text-cream"}`}>همه رزروها</Link>
        <Link href={`/admin/reservations?date=${today}`} className={`rounded-full border px-3 py-1.5 transition ${date === today && !status ? "border-amber/40 bg-amber/10 text-amber" : "border-line text-muted hover:text-cream"}`}>امروز</Link>
        <Link href={`/admin/reservations?date=${tomorrow}`} className={`rounded-full border px-3 py-1.5 transition ${date === tomorrow && !status ? "border-amber/40 bg-amber/10 text-amber" : "border-line text-muted hover:text-cream"}`}>فردا</Link>
        <Link href="/admin/reservations?status=PENDING" className={`rounded-full border px-3 py-1.5 transition ${status === "PENDING" ? "border-amber/40 bg-amber/10 text-amber" : "border-line text-muted hover:text-cream"}`}>در انتظار تایید ({pendingTotal.toLocaleString("fa-IR")})</Link>
        <Link href="/admin/reservations?status=APPROVED" className={`rounded-full border px-3 py-1.5 transition ${status === "APPROVED" ? "border-amber/40 bg-amber/10 text-amber" : "border-line text-muted hover:text-cream"}`}>تاییدشده</Link>
        <Link href="/admin/tables" className="ms-auto text-amber hover:underline">مدیریت میزها و ساعات کاری ←</Link>
      </div>

      <AdminCard className="overflow-hidden"><ReservationsClient reservations={rows} today={today} /></AdminCard>
      <p className="text-[11px] text-muted mt-3 leading-6">حداکثر ۱۰۰ رزرو اخیر نمایش داده می‌شود. برای مشاهده رزروهای قدیمی‌تر از فیلتر تاریخ استفاده کنید. لغو یا رد رزرو، ظرفیت آن بازه زمانی را آزاد می‌کند.</p>
    </div>
  );
}

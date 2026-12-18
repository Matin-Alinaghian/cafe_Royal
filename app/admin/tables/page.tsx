import { redirect } from "next/navigation";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminPageHeader } from "@/components/admin/ui";
import { TablesClient } from "@/components/admin/tables-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "میزها و ساعات رزرو" };

export default async function AdminTablesPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "reservations.manage")) return <AdminAccessDenied />;
  const [tables, settings] = await Promise.all([
    prisma.cafeTable.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { tableBookings: true } } } }),
    prisma.reservationSettings.findUnique({ where: { id: 1 } }),
  ]);
  const base = settings ?? { openTime: "09:00", closeTime: "23:00", slotIntervalMinutes: 30, maxGuestsPerSlot: 40, maxGuestsPerReservation: 12, tableSelectionEnabled: true, advanceBookingDays: 30 };
  const numList = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === "number") : []);
  const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  const closedWeekdays = settings ? numList(settings.closedWeekdays) : [];
  const holidays = settings ? strList(settings.holidays) : [];
  const blockedDates = settings ? strList(settings.blockedDates) : [];
  return (
    <div>
      <AdminPageHeader title="میزها و ساعات رزرو" subtitle="ساعات کاری، ظرفیت هر بازه، روزهای تعطیل و میزهای قابل رزرو را تنظیم کنید." />
      <TablesClient
        tables={tables.map((t) => ({ id: t.id, name: t.name, zone: t.zone ?? "", capacity: t.capacity, isActive: t.isActive, bookings: t._count.tableBookings }))}
        settings={{ openTime: base.openTime, closeTime: base.closeTime, slotIntervalMinutes: base.slotIntervalMinutes, maxGuestsPerSlot: base.maxGuestsPerSlot, maxGuestsPerReservation: base.maxGuestsPerReservation, tableSelectionEnabled: base.tableSelectionEnabled, advanceBookingDays: base.advanceBookingDays, closedWeekdays, holidays, blockedDates }}
      />
    </div>
  );
}

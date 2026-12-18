import { prisma } from "@/lib/prisma";
import { reservationSettingsSchema } from "@/lib/validators";
import { fail, isErrorResponse, logActivity, ok, readJson, requireAdmin, zodMessage } from "@/lib/api";
import { toPublicSettings } from "@/lib/reservations";

export async function PUT(req: Request) {
  const admin = await requireAdmin("reservations.manage");
  if (isErrorResponse(admin)) return admin;
  const parsed = reservationSettingsSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const data = parsed.data;
  if (data.openTime >= data.closeTime) return fail("ساعت پایان باید بعد از ساعت شروع باشد.", 400);
  if (data.maxGuestsPerReservation > data.maxGuestsPerSlot) return fail("حداکثر نفرات هر رزرو نمی‌تواند از ظرفیت هر بازه بیشتر باشد.", 400);
  const row = await prisma.reservationSettings.upsert({
    where: { id: 1 },
    update: {
      openTime: data.openTime, closeTime: data.closeTime, slotIntervalMinutes: data.slotIntervalMinutes,
      maxGuestsPerSlot: data.maxGuestsPerSlot, maxGuestsPerReservation: data.maxGuestsPerReservation,
      tableSelectionEnabled: data.tableSelectionEnabled, advanceBookingDays: data.advanceBookingDays,
      closedWeekdays: data.closedWeekdays, holidays: data.holidays, blockedDates: data.blockedDates,
    },
    create: {
      id: 1, openTime: data.openTime, closeTime: data.closeTime, slotIntervalMinutes: data.slotIntervalMinutes,
      maxGuestsPerSlot: data.maxGuestsPerSlot, maxGuestsPerReservation: data.maxGuestsPerReservation,
      tableSelectionEnabled: data.tableSelectionEnabled, advanceBookingDays: data.advanceBookingDays,
      closedWeekdays: data.closedWeekdays, holidays: data.holidays, blockedDates: data.blockedDates,
    },
  });
  await logActivity(admin.id, "UPDATE", "reservation-settings", "1", { openTime: data.openTime, closeTime: data.closeTime }, req);
  return ok({ settings: toPublicSettings(row) });
}

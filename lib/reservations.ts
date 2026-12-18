import { Prisma, type ReservationSettings, type ReservationStatus } from "@prisma/client";
import { prisma } from "./prisma";
import { reservationNumber as generateReservationNumber, parseDateOnly, tehranDateString } from "./utils";
import { notifyAdmins, notifyCustomer } from "./notifications";

export type PublicReservationSettings = {
  openTime: string;
  closeTime: string;
  slotIntervalMinutes: number;
  maxGuestsPerSlot: number;
  maxGuestsPerReservation: number;
  tableSelectionEnabled: boolean;
  advanceBookingDays: number;
  closedWeekdays: number[];
  holidays: string[];
  blockedDates: string[];
};

function numberArray(value: unknown): number[] {
  return Array.isArray(value) ? value.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6) : [];
}
function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

export function toPublicSettings(s: ReservationSettings): PublicReservationSettings {
  return {
    openTime: s.openTime,
    closeTime: s.closeTime,
    slotIntervalMinutes: s.slotIntervalMinutes,
    maxGuestsPerSlot: s.maxGuestsPerSlot,
    maxGuestsPerReservation: s.maxGuestsPerReservation,
    tableSelectionEnabled: s.tableSelectionEnabled,
    advanceBookingDays: s.advanceBookingDays,
    closedWeekdays: numberArray(s.closedWeekdays),
    holidays: stringArray(s.holidays),
    blockedDates: stringArray(s.blockedDates),
  };
}

export async function getReservationSettings(): Promise<PublicReservationSettings> {
  const row = await prisma.reservationSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  return toPublicSettings(row);
}

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}
function fromMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function buildSlots(settings: PublicReservationSettings): string[] {
  const open = toMinutes(settings.openTime);
  const close = toMinutes(settings.closeTime);
  const interval = Math.max(15, Math.min(240, settings.slotIntervalMinutes || 30));
  const slots: string[] = [];
  for (let t = open; t + interval <= close && slots.length < 96; t += interval) slots.push(fromMinutes(t));
  return slots;
}

function addDaysString(base: string, days: number): string {
  const d = parseDateOnly(base);
  if (!d) return base;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export type DateCheck =
  | { ok: true; date: Date; dateString: string; weekday: number }
  | { ok: false; message: string };

export function validateReservationDate(dateString: string, settings: PublicReservationSettings, now = new Date()): DateCheck {
  const date = parseDateOnly(dateString);
  if (!date) return { ok: false, message: "تاریخ انتخابی معتبر نیست." };
  const today = tehranDateString(now);
  const maxDate = addDaysString(today, Math.max(1, settings.advanceBookingDays));
  if (dateString < today) return { ok: false, message: "امکان رزرو برای تاریخ گذشته وجود ندارد." };
  if (dateString > maxDate) return { ok: false, message: `رزرو حداکثر تا ${settings.advanceBookingDays} روز آینده امکان‌پذیر است.` };
  if (settings.closedWeekdays.includes(date.getUTCDay())) {
    return { ok: false, message: "کافه در این روز تعطیل است. لطفاً روز دیگری انتخاب کنید." };
  }
  if (settings.holidays.includes(dateString) || settings.blockedDates.includes(dateString)) {
    return { ok: false, message: "امکان رزرو در این تاریخ وجود ندارد. لطفاً روز دیگری انتخاب کنید." };
  }
  return { ok: true, date, dateString, weekday: date.getUTCDay() };
}

export type SlotAvailability = {
  time: string;
  available: boolean;
  remainingCapacity: number;
  tables: { id: string; name: string; zone: string | null; capacity: number }[];
};

export type AvailabilityResult = {
  settings: PublicReservationSettings;
  valid: boolean;
  message?: string;
  slots: SlotAvailability[];
};

const ACTIVE_STATUSES: ReservationStatus[] = ["PENDING", "APPROVED", "COMPLETED"];

export async function getAvailability(dateString: string, partySize: number): Promise<AvailabilityResult> {
  const settings = await getReservationSettings();
  const dateCheck = validateReservationDate(dateString, settings);
  if (!dateCheck.ok) return { settings, valid: false, message: dateCheck.message, slots: [] };

  const slots = buildSlots(settings);
  const [tables, reservations, bookings] = await Promise.all([
    prisma.cafeTable.findMany({ where: { isActive: true }, orderBy: { capacity: "asc" } }),
    prisma.reservation.findMany({
      where: { date: dateCheck.date, timeSlot: { in: slots }, status: { in: ACTIVE_STATUSES } },
      select: { timeSlot: true, partySize: true, tableId: true },
    }),
    prisma.tableBooking.findMany({ where: { date: dateCheck.date, timeSlot: { in: slots } }, select: { timeSlot: true, tableId: true } }),
  ]);

  const tableCapacitySum = tables.reduce((sum, t) => sum + t.capacity, 0);
  const totalCapacity = Math.max(0, Math.min(tableCapacitySum > 0 ? tableCapacitySum : settings.maxGuestsPerSlot, settings.maxGuestsPerSlot));

  const bookedBySlot = new Map<string, number>();
  for (const r of reservations) bookedBySlot.set(r.timeSlot, (bookedBySlot.get(r.timeSlot) ?? 0) + r.partySize);
  const bookedTables = new Set(bookings.map((b) => `${b.timeSlot}|${b.tableId}`));

  const now = new Date();
  const today = tehranDateString(now);
  // Tehran current minutes (for hiding past slots today)
  const tehranParts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit", hour12: false }).format(now).split(":");
  const nowMinutes = Number(tehranParts[0]) * 60 + Number(tehranParts[1]);

  const result: SlotAvailability[] = slots.map((time) => {
    const booked = bookedBySlot.get(time) ?? 0;
    const remainingCapacity = Math.max(0, totalCapacity - booked);
    const freeTables = tables
      .filter((t) => t.capacity >= partySize && !bookedTables.has(`${time}|${t.id}`))
      .map((t) => ({ id: t.id, name: t.name, zone: t.zone, capacity: t.capacity }));
    const past = dateString === today && toMinutes(time) <= nowMinutes + 30;
    const peopleOk = partySize >= 1 && partySize <= settings.maxGuestsPerReservation;
    const needsTable = settings.tableSelectionEnabled;
    const capacityOk = remainingCapacity >= partySize && (!needsTable || freeTables.length > 0);
    return { time, available: !past && peopleOk && capacityOk, remainingCapacity, tables: freeTables };
  });

  return { settings, valid: true, slots: result };
}

export type CreateReservationInput = {
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  date: string;
  timeSlot: string;
  partySize: number;
  tableId?: string | null;
  specialRequests?: string | null;
};

export type CreateReservationResult =
  | { ok: true; id: string; reservationNumber: string; date: string; timeSlot: string }
  | { ok: false; message: string; status?: number };

export async function createReservation(input: CreateReservationInput, userId: string | null): Promise<CreateReservationResult> {
  const settingsRow = await prisma.reservationSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
  const settings = toPublicSettings(settingsRow);
  const dateCheck = validateReservationDate(input.date, settings);
  if (!dateCheck.ok) return { ok: false, message: dateCheck.message };

  const allowedSlots = buildSlots(settings);
  if (!allowedSlots.includes(input.timeSlot)) return { ok: false, message: "ساعت انتخابی در ساعات کاری کافه نیست." };
  if (input.partySize < 1 || input.partySize > settings.maxGuestsPerReservation) {
    return { ok: false, message: `تعداد نفرات باید بین ۱ تا ${settings.maxGuestsPerReservation} نفر باشد.` };
  }

  const todayStr = tehranDateString();
  if (input.date === todayStr) {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit", hour12: false }).format(now).split(":");
    if (toMinutes(input.timeSlot) <= Number(parts[0]) * 60 + Number(parts[1]) + 30) {
      return { ok: false, message: "این ساعت برای امروز گذشته یا بسیار نزدیک است. لطفاً ساعت یا روز دیگری انتخاب کنید." };
    }
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const created = await prisma.$transaction(
        async (tx) => {
          const tables = await tx.cafeTable.findMany({ where: { isActive: true } });
          const existing = await tx.reservation.findMany({
            where: { date: dateCheck.date, timeSlot: input.timeSlot, status: { in: ACTIVE_STATUSES } },
            select: { partySize: true, tableId: true, tableBooking: { select: { tableId: true } } },
          });
          const tableCapacitySum = tables.reduce((sum, t) => sum + t.capacity, 0);
          const totalCapacity = Math.max(0, Math.min(tableCapacitySum > 0 ? tableCapacitySum : settings.maxGuestsPerSlot, settings.maxGuestsPerSlot));
          const bookedPeople = existing.reduce((sum, r) => sum + r.partySize, 0);
          if (bookedPeople + input.partySize > totalCapacity) {
            throw new ReservationError("ظرفیت این ساعت تکمیل شده است. لطفاً ساعت یا روز دیگری انتخاب کنید.", 409);
          }

          let table: { id: string; name: string; capacity: number; zone: string | null } | null = null;
          if (settings.tableSelectionEnabled) {
            if (!input.tableId) throw new ReservationError("لطفاً میز مورد نظر خود را انتخاب کنید.", 400);
            table = tables.find((t) => t.id === input.tableId) ?? null;
            if (!table) throw new ReservationError("میز انتخابی معتبر یا فعال نیست.", 400);
            if (table.capacity < input.partySize) throw new ReservationError("ظرفیت این میز برای تعداد نفرات انتخابی کافی نیست.", 400);
            const taken = await tx.tableBooking.findUnique({
              where: { tableId_date_timeSlot: { tableId: table.id, date: dateCheck.date, timeSlot: input.timeSlot } },
              select: { id: true },
            });
            if (taken) throw new ReservationError("این میز در این ساعت رزرو شده است. لطفاً میز یا ساعت دیگری انتخاب کنید.", 409);
          }

          let number = generateReservationNumber();
          for (let i = 0; i < 4; i++) {
            const exists = await tx.reservation.findUnique({ where: { reservationNumber: number }, select: { id: true } });
            if (!exists) break;
            number = generateReservationNumber();
          }

          const reservation = await tx.reservation.create({
            data: {
              reservationNumber: number,
              userId: userId ?? undefined,
              customerName: input.customerName.trim(),
              customerPhone: input.customerPhone,
              customerEmail: input.customerEmail?.trim().toLowerCase() || undefined,
              date: dateCheck.date,
              timeSlot: input.timeSlot,
              partySize: input.partySize,
              tableId: table?.id ?? null,
              specialRequests: input.specialRequests?.trim() || null,
              status: "PENDING",
            },
          });

          if (table) {
            await tx.tableBooking.create({
              data: { tableId: table.id, reservationId: reservation.id, date: dateCheck.date, timeSlot: input.timeSlot },
            });
          }
          return reservation;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 15000 }
      );

      await Promise.allSettled([
        notifyAdmins({
          type: "NEW_RESERVATION",
          titleFa: "رزرو جدید ثبت شد",
          titleEn: "New reservation received",
          bodyFa: `رزرو ${created.reservationNumber} برای ${input.date} ساعت ${input.timeSlot} و ${input.partySize} نفر در انتظار تایید است.`,
          bodyEn: `Reservation ${created.reservationNumber} is awaiting approval.`,
          link: `/admin/reservations`,
        }),
        notifyCustomer({
          userId,
          email: input.customerEmail,
          phone: input.customerPhone,
          type: "RESERVATION_CREATED",
          titleFa: "درخواست رزرو شما ثبت شد",
          titleEn: "Your reservation request was received",
          bodyFa: `رزرو ${created.reservationNumber} برای تاریخ ${input.date} ساعت ${input.timeSlot} ثبت شد و پس از تایید کافه به شما اطلاع می‌دهیم.`,
          bodyEn: `Reservation ${created.reservationNumber} for ${input.date} at ${input.timeSlot} is pending approval.`,
          link: userId ? "/account?tab=reservations" : null,
          sms: false,
        }),
      ]);

      return { ok: true, id: created.id, reservationNumber: created.reservationNumber, date: input.date, timeSlot: input.timeSlot };
    } catch (error) {
      if (error instanceof ReservationError) return { ok: false, message: error.message, status: error.status };
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") {
          return { ok: false, message: "این میز همین لحظه رزرو شد. لطفاً میز یا ساعت دیگری انتخاب کنید.", status: 409 };
        }
        if (error.code === "P2034" && attempt === 0) continue;
        if (error.code === "P2034") {
          return { ok: false, message: "ظرفیت هم‌زمان در حال تغییر بود. لطفاً دوباره تلاش کنید.", status: 409 };
        }
      }
      console.error("[create-reservation]", error);
      return { ok: false, message: "ثبت رزرو با خطا مواجه شد. لطفاً دوباره تلاش کنید.", status: 500 };
    }
  }
  return { ok: false, message: "ثبت رزرو انجام نشد. لطفاً دوباره تلاش کنید.", status: 500 };
}

export class ReservationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "ReservationError";
    this.status = status;
  }
}

/** Update reservation status and free the table hold when it can no longer occupy the slot. */
export async function updateReservationStatus(
  reservationId: string,
  status: ReservationStatus
): Promise<{ ok: true; reservation: { id: string; reservationNumber: string; status: ReservationStatus; userId: string | null; email: string | null; phone: string | null } } | { ok: false; message: string; status: number }> {
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.reservation.findUnique({ where: { id: reservationId } });
      if (!existing) throw new ReservationError("رزرو یافت نشد.", 404);
      const reservation = await tx.reservation.update({ where: { id: reservationId }, data: { status } });
      if (["REJECTED", "CANCELLED", "NO_SHOW"].includes(status)) {
        await tx.tableBooking.deleteMany({ where: { reservationId } });
      }
      return reservation;
    });

    const faStatus: Record<string, string> = {
      PENDING: "در انتظار تایید",
      APPROVED: "تایید شده",
      REJECTED: "رد شده",
      CANCELLED: "لغو شده",
      COMPLETED: "انجام شده",
      NO_SHOW: "عدم حضور",
    };
    await notifyCustomer({
      userId: updated.userId,
      email: updated.customerEmail,
      phone: updated.customerPhone,
      type: "RESERVATION_STATUS",
      titleFa: `وضعیت رزرو شما: ${faStatus[status]}`,
      titleEn: `Reservation status: ${status}`,
      bodyFa: `رزرو ${updated.reservationNumber} (${updated.timeSlot}) به وضعیت «${faStatus[status]}» تغییر کرد.`,
      bodyEn: `Reservation ${updated.reservationNumber} is now ${status}.`,
      link: updated.userId ? "/account?tab=reservations" : null,
      sms: status === "APPROVED" || status === "REJECTED" || status === "CANCELLED",
    });

    return {
      ok: true,
      reservation: {
        id: updated.id,
        reservationNumber: updated.reservationNumber,
        status: updated.status,
        userId: updated.userId,
        email: updated.customerEmail,
        phone: updated.customerPhone,
      },
    };
  } catch (error) {
    if (error instanceof ReservationError) return { ok: false, message: error.message, status: error.status };
    console.error("[update-reservation-status]", error);
    return { ok: false, message: "تغییر وضعیت رزرو انجام نشد.", status: 500 };
  }
}

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { tableSchema } from "@/lib/validators";
import { fail, isErrorResponse, logActivity, ok, readJson, requireAdmin, zodMessage } from "@/lib/api";

export async function POST(req: Request) {
  const admin = await requireAdmin("reservations.manage");
  if (isErrorResponse(admin)) return admin;
  const parsed = tableSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const d = parsed.data;
  try {
    const table = await prisma.cafeTable.create({ data: { name: d.name, zone: d.zone || null, capacity: d.capacity, isActive: d.isActive } });
    await logActivity(admin.id, "CREATE", "table", table.id, { name: table.name, capacity: table.capacity }, req);
    return ok({ table }, 201);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail("میزی با این نام از قبل وجود دارد.", 409);
    console.error("[admin:table:create]", error);
    return fail("ثبت میز انجام نشد.", 500);
  }
}

export async function PUT(req: Request) {
  const admin = await requireAdmin("reservations.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه میز معتبر نیست.", 400);
  const parsed = tableSchema.safeParse(body);
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const d = parsed.data;
  const existing = await prisma.cafeTable.findUnique({ where: { id } });
  if (!existing) return fail("میز یافت نشد.", 404);
  // Do not allow capacity below the party size of an upcoming table hold.
  if (d.capacity < existing.capacity) {
    const upcoming = await prisma.reservation.findFirst({
      where: { tableId: id, status: { in: ["PENDING", "APPROVED"] }, partySize: { gt: d.capacity } },
      select: { reservationNumber: true },
    });
    if (upcoming) return fail(`ظرفیت جدید با رزرو ${upcoming.reservationNumber} سازگار نیست.`, 409);
  }
  try {
    const table = await prisma.cafeTable.update({ where: { id }, data: { name: d.name, zone: d.zone || null, capacity: d.capacity, isActive: d.isActive } });
    await logActivity(admin.id, "UPDATE", "table", id, { name: table.name }, req);
    return ok({ table });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail("میزی با این نام از قبل وجود دارد.", 409);
    console.error("[admin:table:update]", error);
    return fail("به‌روزرسانی میز انجام نشد.", 500);
  }
}

export async function DELETE(req: Request) {
  const admin = await requireAdmin("reservations.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه میز معتبر نیست.", 400);
  const table = await prisma.cafeTable.findUnique({ where: { id }, include: { _count: { select: { tableBookings: true } } } });
  if (!table) return fail("میز یافت نشد.", 404);
  if (table._count.tableBookings > 0) return fail("این میز رزرو فعال دارد و قابل حذف نیست. ابتدا رزرو را لغو یا میز را غیرفعال کنید.", 409);
  await prisma.cafeTable.delete({ where: { id } });
  await logActivity(admin.id, "DELETE", "table", id, { name: table.name }, req);
  return ok({ ok: true });
}

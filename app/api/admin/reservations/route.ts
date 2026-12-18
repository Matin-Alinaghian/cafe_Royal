import { reservationStatusSchema } from "@/lib/validators";
import { fail, isErrorResponse, logActivity, ok, readJson, requireAdmin, zodMessage } from "@/lib/api";
import { updateReservationStatus } from "@/lib/reservations";

export async function PATCH(req: Request) {
  const admin = await requireAdmin("reservations.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه رزرو معتبر نیست.", 400);
  const parsed = reservationStatusSchema.safeParse(body);
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const result = await updateReservationStatus(id, parsed.data.status);
  if (!result.ok) return fail(result.message, result.status);
  await logActivity(admin.id, "STATUS", "reservation", id, { status: parsed.data.status }, req);
  return ok({ reservation: result.reservation });
}

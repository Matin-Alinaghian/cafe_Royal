import { reservationCreateSchema } from "@/lib/validators";
import { fail, ok, readJson, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getCustomerSession } from "@/lib/auth";
import { createReservation } from "@/lib/reservations";

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "reservation", 10, 10 * 60 * 1000);
  if (limited) return limited;
  const parsed = reservationCreateSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const session = await getCustomerSession();
  const result = await createReservation(parsed.data, session?.id ?? null);
  if (!result.ok) return fail(result.message, result.status || 400);
  return ok(result, 201);
}

import { fail, ok } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getAvailability } from "@/lib/reservations";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const limited = enforceRateLimit(req, "availability", 80, 60 * 1000);
  if (limited) return limited;
  const url = new URL(req.url);
  const date = url.searchParams.get("date") || "";
  const partySize = Math.max(1, Math.min(100, Number(url.searchParams.get("partySize") || 2)));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail("تاریخ انتخابی معتبر نیست.", 400);
  try {
    const result = await getAvailability(date, partySize);
    return ok(result);
  } catch (error) {
    console.error("[availability]", error);
    return fail("بررسی ظرفیت رزرو انجام نشد.", 500);
  }
}

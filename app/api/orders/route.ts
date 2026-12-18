import { checkoutSchema } from "@/lib/validators";
import { fail, ok, readJson, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getCustomerSession } from "@/lib/auth";
import { createOrder } from "@/lib/orders";

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "checkout", 12, 10 * 60 * 1000);
  if (limited) return limited;
  const parsed = checkoutSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const session = await getCustomerSession();
  const result = await createOrder(parsed.data, session?.id ?? null);
  if (!result.ok) {
    return fail(result.message, result.status || 400, {
      field: result.field ?? null,
      orderNumber: result.orderNumber ?? null,
      accessToken: result.accessToken ?? null,
    });
  }
  return ok(
    {
      orderId: result.orderId,
      orderNumber: result.orderNumber,
      accessToken: result.accessToken,
      requiresOnlinePayment: result.requiresOnlinePayment,
      paymentUrl: result.paymentUrl ?? null,
      total: result.total,
    },
    201
  );
}

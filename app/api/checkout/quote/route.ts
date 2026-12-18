import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { quoteSchema } from "@/lib/validators";
import { fail, ok, readJson, zodMessage } from "@/lib/api";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getCustomerSession } from "@/lib/auth";
import { computeQuote, QuoteError } from "@/lib/pricing";

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "quote", 80, 60 * 1000);
  if (limited) return limited;
  const parsed = quoteSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const session = await getCustomerSession();
  try {
    const quote = await computeQuote(prisma as unknown as Prisma.TransactionClient, {
      items: parsed.data.items,
      fulfillment: parsed.data.fulfillment,
      couponCode: parsed.data.couponCode || null,
      giftCardCode: parsed.data.giftCardCode || null,
      useLoyalty: parsed.data.useLoyalty,
      userId: session?.id ?? null,
    });
    return ok({ quote });
  } catch (error) {
    if (error instanceof QuoteError) return fail(error.message, 400, { field: error.field ?? null });
    console.error("[quote]", error);
    return fail("محاسبه مبلغ سفارش انجام نشد. لطفاً دوباره تلاش کنید.", 500);
  }
}

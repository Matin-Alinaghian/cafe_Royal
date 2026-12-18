import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyZarinpalPayment } from "@/lib/payments/zarinpal";
import { cancelOrRejectOrder, markOrderPaid } from "@/lib/orders";

export const dynamic = "force-dynamic";

/**
 * Zarinpal callback. Never trusts the query string for payment success:
 * every OK callback is verified server-to-server with the exact order amount.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const appUrl = (process.env.APP_URL || url.origin).replace(/\/$/, "");
  const orderId = url.searchParams.get("order") || "";
  const authority = url.searchParams.get("Authority") || url.searchParams.get("authority") || "";
  const status = url.searchParams.get("Status") || "";

  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, appUrl), 303);

  if (!orderId || !authority) return redirectTo("/track?payment=failed");

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { payment: true } });
  if (!order || !order.payment) return redirectTo("/track?payment=failed");
  const destBase = `/order/${encodeURIComponent(order.orderNumber)}?key=${encodeURIComponent(order.accessToken)}`;

  // Replay of an already verified callback is idempotent.
  if (order.paymentStatus === "PAID") return redirectTo(`${destBase}&payment=success`);

  if (!order.payment.authority || order.payment.authority !== authority) {
    console.error("[zarinpal:callback-authority-mismatch]", order.orderNumber);
    return redirectTo(`${destBase}&payment=failed`);
  }

  const failResponse = async (paymentStatus: "FAILED" | "CANCELLED", extra: Record<string, unknown>) => {
    await prisma.payment.updateMany({ where: { orderId: order.id }, data: { status: paymentStatus, gatewayResponse: extra as unknown as Prisma.InputJsonValue } }).catch(() => undefined);
    await cancelOrRejectOrder(order.id, "CANCELLED", { paymentStatus }).catch((error) => console.error("[zarinpal:cancel]", error));
  };

  if (status !== "OK") {
    await failResponse("CANCELLED", { callbackStatus: status || "NOK", cancelledAt: new Date().toISOString() });
    return redirectTo(`${destBase}&payment=cancelled`);
  }

  const verify = await verifyZarinpalPayment({ amountRial: order.total * 10, authority });
  if (!verify.ok) {
    await failResponse("FAILED", { callbackStatus: status, verifyCode: verify.code, message: verify.message });
    return redirectTo(`${destBase}&payment=failed`);
  }

  const paid = await markOrderPaid(order.id, {
    gateway: "zarinpal",
    refId: verify.refId,
    gatewayResponse: { code: verify.code, refId: verify.refId, cardPan: verify.cardPan ?? null },
  });
  if (!paid) return redirectTo(`${destBase}&payment=failed`);
  return redirectTo(`${destBase}&payment=success`);
}

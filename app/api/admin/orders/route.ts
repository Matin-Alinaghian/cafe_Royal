import { prisma } from "@/lib/prisma";
import { orderStatusUpdateSchema } from "@/lib/validators";
import { fail, isErrorResponse, logActivity, ok, readJson, requireAdmin, zodMessage } from "@/lib/api";
import { cancelOrRejectOrder, markOrderPaid } from "@/lib/orders";
import { notifyCustomer } from "@/lib/notifications";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/constants";
import type { OrderStatus, PaymentStatus } from "@prisma/client";

export async function PATCH(req: Request) {
  const admin = await requireAdmin("orders.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه سفارش معتبر نیست.", 400);
  const parsed = orderStatusUpdateSchema.safeParse(body);
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const { status, paymentStatus } = parsed.data;
  if (!status && !paymentStatus) return fail("وضعیتی برای تغییر ارسال نشده است.", 400);

  const existing = await prisma.order.findUnique({ where: { id }, include: { payment: true } });
  if (!existing) return fail("سفارش یافت نشد.", 404);

  if (status && status !== existing.status) {
    if (status === "CANCELLED" || status === "REJECTED") {
      await cancelOrRejectOrder(id, status, paymentStatus ? { paymentStatus } : {});
    } else {
      const next = await prisma.order.update({
        where: { id },
        data: {
          status: status as OrderStatus,
          ...(status === "CONFIRMED" && !existing.confirmedAt ? { confirmedAt: new Date() } : {}),
          ...(status === "DELIVERED" || status === "COMPLETED" ? { deliveredAt: existing.deliveredAt ?? new Date() } : {}),
        },
      });
      await notifyCustomer({
        userId: next.userId,
        email: next.customerEmail,
        phone: next.customerPhone,
        type: "ORDER_STATUS",
        titleFa: `وضعیت سفارش شما: ${ORDER_STATUS_LABELS[status]?.fa ?? status}`,
        titleEn: `Order status: ${ORDER_STATUS_LABELS[status]?.en ?? status}`,
        bodyFa: `سفارش ${next.orderNumber} به وضعیت «${ORDER_STATUS_LABELS[status]?.fa ?? status}» تغییر کرد.`,
        bodyEn: `Order ${next.orderNumber} is now ${ORDER_STATUS_LABELS[status]?.en ?? status}.`,
        link: `/order/${next.orderNumber}?key=${next.accessToken}`,
        sms: status === "READY" || status === "OUT_FOR_DELIVERY",
      });
    }
    await logActivity(admin.id, "STATUS", "order", id, { from: existing.status, to: status }, req);
  }

  if (paymentStatus && paymentStatus !== existing.paymentStatus) {
    if (paymentStatus === "PAID") {
      await markOrderPaid(id, { gateway: existing.payment?.gateway || "manual" });
    } else {
      await prisma.$transaction([
        prisma.order.update({ where: { id }, data: { paymentStatus: paymentStatus as PaymentStatus } }),
        prisma.payment.updateMany({ where: { orderId: id }, data: { status: paymentStatus as PaymentStatus } }),
      ]);
      await notifyCustomer({
        userId: existing.userId,
        email: existing.customerEmail,
        phone: existing.customerPhone,
        type: "PAYMENT_STATUS",
        titleFa: `وضعیت پرداخت سفارش: ${PAYMENT_STATUS_LABELS[paymentStatus]?.fa ?? paymentStatus}`,
        titleEn: `Payment status: ${PAYMENT_STATUS_LABELS[paymentStatus]?.en ?? paymentStatus}`,
        bodyFa: `وضعیت پرداخت سفارش ${existing.orderNumber} به «${PAYMENT_STATUS_LABELS[paymentStatus]?.fa ?? paymentStatus}» تغییر کرد.`,
        bodyEn: `Payment for order ${existing.orderNumber} is now ${PAYMENT_STATUS_LABELS[paymentStatus]?.en ?? paymentStatus}.`,
        link: `/order/${existing.orderNumber}?key=${existing.accessToken}`,
      });
    }
    await logActivity(admin.id, "PAYMENT", "order", id, { from: existing.paymentStatus, to: paymentStatus }, req);
  }

  const order = await prisma.order.findUnique({ where: { id }, select: { id: true, orderNumber: true, status: true, paymentStatus: true } });
  return ok({ order });
}

import crypto from "node:crypto";
import { Prisma, type OrderStatus, type PaymentStatus } from "@prisma/client";
import { prisma } from "./prisma";
import { computeQuote, QuoteError } from "./pricing";
import { requestZarinpalPayment, zarinpalConfigured } from "./payments/zarinpal";
import { LOYALTY_EARN_DIVISOR, SHIPPING_FLAT } from "./constants";
import { notifyAdmins, notifyCustomer } from "./notifications";
import { orderNumber as generateOrderNumber } from "./utils";

export type CheckoutPayload = {
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  fulfillment: "DELIVERY" | "PICKUP";
  deliveryProvince?: string | null;
  deliveryCity?: string | null;
  deliveryAddress?: string | null;
  postalCode?: string | null;
  notes?: string | null;
  paymentMethod: "ONLINE" | "CASH_ON_DELIVERY" | "PAY_AT_CAFE";
  items: { productId: string; quantity: number; variantId?: string | null; optionChoiceIds?: string[] }[];
  couponCode?: string | null;
  giftCardCode?: string | null;
  useLoyalty?: boolean;
};

export type CreateOrderResult =
  | { ok: true; orderId: string; orderNumber: string; accessToken: string; paymentUrl?: string; total: number; requiresOnlinePayment: boolean }
  | { ok: false; message: string; field?: string; status?: number; orderNumber?: string; accessToken?: string };

/** Restore stock, coupon usage, gift-card balance and loyalty points for a cancelled/rejected order. Idempotent. */
export async function restoreOrderResources(tx: Prisma.TransactionClient, orderId: string): Promise<void> {
  const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order || order.stockRestored) return;

  for (const item of order.items) {
    if (item.productId) {
      await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } }).catch(() => undefined);
    }
  }
  if (order.couponId && !order.couponId.startsWith("__")) {
    await tx.coupon
      .updateMany({ where: { id: order.couponId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } })
      .catch(() => undefined);
  }
  if (order.giftCardId && order.giftCardAmount > 0) {
    await tx.giftCard
      .update({ where: { id: order.giftCardId }, data: { balance: { increment: order.giftCardAmount } } })
      .catch(() => undefined);
  }
  if (order.userId && order.loyaltyPointsUsed > 0) {
    await tx.user.update({ where: { id: order.userId }, data: { loyaltyPoints: { increment: order.loyaltyPointsUsed } } });
    await tx.loyaltyTransaction.create({
      data: {
        userId: order.userId,
        points: order.loyaltyPointsUsed,
        type: "REFUND",
        reason: `بازگشت امتیاز سفارش ${order.orderNumber}`,
        orderId: order.id,
      },
    });
  }
  await tx.order.update({ where: { id: order.id }, data: { stockRestored: true } });
}

/** Mark order as paid, award loyalty points once, update the payment row. Idempotent. */
export async function markOrderPaid(
  orderId: string,
  options: { gateway: string; refId?: string | null; gatewayResponse?: unknown; cardPan?: string | null }
): Promise<{ orderNumber: string; userId: string | null; email: string | null; phone: string | null; customerName: string; total: number; alreadyPaid: boolean } | null> {
  const safeResponse = options.gatewayResponse === undefined ? undefined : (JSON.parse(JSON.stringify(options.gatewayResponse)) as Prisma.InputJsonValue);

  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) return null;
    if (order.paymentStatus === "PAID") {
      return { ...order, alreadyPaid: true };
    }

    const pointsEarned = order.userId && order.loyaltyPointsEarned === 0 ? Math.floor(order.total / LOYALTY_EARN_DIVISOR) : order.loyaltyPointsEarned;
    const shouldAward = Boolean(order.userId && order.loyaltyPointsEarned === 0 && pointsEarned > 0);

    const updated = await tx.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: "PAID",
        paidAt: new Date(),
        loyaltyPointsEarned: pointsEarned,
        ...(order.status === "PENDING" ? { status: "CONFIRMED", confirmedAt: new Date() } : {}),
      },
    });

    await tx.payment.updateMany({
      where: { orderId: order.id },
      data: {
        status: "PAID",
        verifiedAt: new Date(),
        gateway: options.gateway,
        ...(options.refId ? { refId: options.refId } : {}),
        ...(safeResponse !== undefined ? { gatewayResponse: safeResponse } : {}),
      },
    });

    if (shouldAward && order.userId) {
      await tx.user.update({ where: { id: order.userId }, data: { loyaltyPoints: { increment: pointsEarned } } });
      await tx.loyaltyTransaction.create({
        data: {
          userId: order.userId,
          points: pointsEarned,
          type: "EARN",
          reason: `امتیاز خرید سفارش ${order.orderNumber}`,
          orderId: order.id,
        },
      });
    }
    return { ...updated, alreadyPaid: false };
  });

  if (!result) return null;

  if (!result.alreadyPaid) {
    const status = result.status === "CONFIRMED" ? "confirmed" : result.status;
    await Promise.allSettled([
      notifyAdmins({
        type: "PAYMENT",
        titleFa: "پرداخت جدید ثبت شد",
        titleEn: "New payment received",
        bodyFa: `سفارش ${result.orderNumber} به مبلغ ${result.total.toLocaleString("fa-IR")} تومان پرداخت شد.`,
        bodyEn: `Order ${result.orderNumber} was paid.`,
        link: `/admin/orders/${result.id}`,
      }),
      notifyCustomer({
        userId: result.userId,
        email: result.customerEmail,
        phone: result.customerPhone,
        type: "ORDER_PAID",
        titleFa: "پرداخت شما با موفقیت ثبت شد",
        titleEn: "Your payment was successful",
        bodyFa: `سفارش ${result.orderNumber} پرداخت شد و وضعیت آن «${status === "confirmed" ? "تایید شده" : status}» است.`,
        bodyEn: `Order ${result.orderNumber} has been paid successfully.`,
        link: `/order/${result.orderNumber}?key=${result.accessToken}`,
        sms: true,
      }),
    ]);
  }

  return {
    orderNumber: result.orderNumber,
    userId: result.userId,
    email: result.customerEmail,
    phone: result.customerPhone,
    customerName: result.customerName,
    total: result.total,
    alreadyPaid: result.alreadyPaid,
  };
}

/** Cancel or reject an order and restore reserved resources. */
export async function cancelOrRejectOrder(
  orderId: string,
  nextStatus: "CANCELLED" | "REJECTED",
  options: { paymentStatus?: PaymentStatus } = {}
): Promise<{ orderNumber: string; userId: string | null; email: string | null; phone: string | null; alreadyFinal: boolean; status: OrderStatus } | null> {
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) return null;
    if (order.status === "CANCELLED" || order.status === "REJECTED") {
      return { ...order, alreadyFinal: true };
    }
    await restoreOrderResources(tx, order.id);
    const updated = await tx.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        ...(options.paymentStatus ? { paymentStatus: options.paymentStatus } : {}),
      },
    });
    if (options.paymentStatus) {
      await tx.payment.updateMany({ where: { orderId: order.id }, data: { status: options.paymentStatus } });
    } else if (order.paymentStatus === "PENDING") {
      await tx.order.update({ where: { id: order.id }, data: { paymentStatus: "CANCELLED" } });
      await tx.payment.updateMany({ where: { orderId: order.id }, data: { status: "CANCELLED" } });
      updated.paymentStatus = "CANCELLED";
    }
    return { ...updated, alreadyFinal: false };
  });

  if (!result) return null;
  if (!result.alreadyFinal) {
    await notifyCustomer({
      userId: result.userId,
      email: result.customerEmail,
      phone: result.customerPhone,
      type: "ORDER_STATUS",
      titleFa: nextStatus === "REJECTED" ? "سفارش شما پذیرفته نشد" : "سفارش شما لغو شد",
      titleEn: nextStatus === "REJECTED" ? "Your order was rejected" : "Your order was cancelled",
      bodyFa: nextStatus === "REJECTED" ? `متاسفانه سفارش ${result.orderNumber} قابل تایید نبود. در صورت پرداخت، مبلغ طی فرایند بازگشت وجه به شما بازگردانده می‌شود.` : `سفارش ${result.orderNumber} لغو شد.`,
      bodyEn: `Order ${result.orderNumber} is now ${nextStatus.toLowerCase()}.`,
      link: `/order/${result.orderNumber}?key=${result.accessToken}`,
      sms: true,
    });
  }
  return {
    orderNumber: result.orderNumber,
    userId: result.userId,
    email: result.customerEmail,
    phone: result.customerPhone,
    alreadyFinal: result.alreadyFinal,
    status: result.status,
  };
}

/**
 * Create an order from authoritative server-side data.
 * - Reserves stock, coupon usage, gift-card balance and loyalty points inside a serializable transaction.
 * - For online payments, creates a Zarinpal payment request. Failure cancels the order and restores resources.
 */
export async function createOrder(payload: CheckoutPayload, userId: string | null): Promise<CreateOrderResult> {
  const fulfillment = payload.fulfillment;
  if (payload.paymentMethod === "ONLINE" && !zarinpalConfigured()) {
    return { ok: false, message: "پرداخت آنلاین در حال حاضر پیکربندی نشده است. لطفاً روش پرداخت دیگری انتخاب کنید.", field: "paymentMethod", status: 400 };
  }
  if (payload.paymentMethod === "PAY_AT_CAFE" && fulfillment !== "PICKUP") {
    return { ok: false, message: "پرداخت در کافه فقط برای سفارش‌های حضوری (پیکاپ) امکان‌پذیر است.", field: "paymentMethod" };
  }
  if (payload.paymentMethod === "CASH_ON_DELIVERY" && fulfillment !== "DELIVERY") {
    return { ok: false, message: "پرداخت نقدی هنگام تحویل فقط برای سفارش‌های ارسالی امکان‌پذیر است.", field: "paymentMethod" };
  }
  if (fulfillment === "DELIVERY") {
    if (!payload.deliveryProvince?.trim() || !payload.deliveryCity?.trim() || !payload.deliveryAddress?.trim()) {
      return { ok: false, message: "استان، شهر و آدرس کامل برای ارسال سفارش الزامی است.", field: "deliveryAddress" };
    }
  }

  const accessToken = crypto.randomBytes(24).toString("hex");
  const paymentStatus: PaymentStatus = payload.paymentMethod === "ONLINE" ? "PENDING" : "UNPAID";

  let created: { id: string; orderNumber: string; total: number } | null = null;

  try {
    created = await prisma.$transaction(
      async (tx) => {
        const quote = await computeQuote(tx, {
          items: payload.items,
          fulfillment,
          couponCode: payload.couponCode,
          giftCardCode: payload.giftCardCode,
          useLoyalty: Boolean(payload.useLoyalty),
          userId,
        });

        // Reserve stock atomically. updateMany with stock >= qty prevents overselling.
        const lowStockAlerts: { nameFa: string; stock: number; productId: string }[] = [];
        const productRows = await tx.product.findMany({ where: { id: { in: quote.items.map((i) => i.productId) } } });
        const productMap = new Map(productRows.map((p) => [p.id, p]));

        for (const line of quote.items) {
          const res = await tx.product.updateMany({
            where: { id: line.productId, stock: { gte: line.quantity }, isPublished: true },
            data: { stock: { decrement: line.quantity } },
          });
          if (res.count === 0) throw new QuoteError(`موجودی «${line.nameFa}» کافی نیست. لطفاً سبد خرید را به‌روزرسانی کنید.`, "items");
          const product = productMap.get(line.productId);
          if (product) {
            const remaining = product.stock - line.quantity;
            if (remaining <= product.lowStockThreshold) {
              lowStockAlerts.push({ nameFa: product.nameFa, stock: remaining, productId: product.id });
            }
          }
        }

        if (quote.couponId) {
          const affected = await tx.$executeRaw`UPDATE "Coupon" SET "usedCount" = "usedCount" + 1 WHERE "id" = ${quote.couponId} AND ("usageLimit" IS NULL OR "usedCount" < "usageLimit")`;
          if (affected === 0) throw new QuoteError("ظرفیت استفاده از این کد تخفیف تکمیل شده است.", "couponCode");
        }

        if (quote.giftCardId && quote.giftCardAmount > 0) {
          const res = await tx.giftCard.updateMany({
            where: { id: quote.giftCardId, isActive: true, balance: { gte: quote.giftCardAmount } },
            data: { balance: { decrement: quote.giftCardAmount } },
          });
          if (res.count === 0) throw new QuoteError("موجودی کارت هدیه کافی نیست.", "giftCardCode");
        }

        if (userId && quote.loyaltyPointsUsed > 0) {
          const res = await tx.user.updateMany({
            where: { id: userId, loyaltyPoints: { gte: quote.loyaltyPointsUsed } },
            data: { loyaltyPoints: { decrement: quote.loyaltyPointsUsed } },
          });
          if (res.count === 0) throw new QuoteError("امتیاز وفاداری کافی نیست.", "useLoyalty");
        }

        let orderNo = generateOrderNumber();
        for (let attempt = 0; attempt < 4; attempt++) {
          const exists = await tx.order.findUnique({ where: { orderNumber: orderNo }, select: { id: true } });
          if (!exists) break;
          orderNo = generateOrderNumber();
        }

        const andar = await tx.order.create({
          data: {
            orderNumber: orderNo,
            accessToken,
            userId: userId ?? undefined,
            customerName: payload.customerName.trim(),
            customerPhone: payload.customerPhone,
            customerEmail: payload.customerEmail?.trim().toLowerCase() || undefined,
            fulfillment,
            deliveryProvince: fulfillment === "DELIVERY" ? payload.deliveryProvince?.trim() : null,
            deliveryCity: fulfillment === "DELIVERY" ? payload.deliveryCity?.trim() : null,
            deliveryAddress: fulfillment === "DELIVERY" ? payload.deliveryAddress?.trim() : null,
            postalCode: fulfillment === "DELIVERY" ? payload.postalCode?.trim() || null : null,
            notes: payload.notes?.trim() || null,
            status: "PENDING",
            paymentStatus,
            paymentMethod: payload.paymentMethod,
            subtotal: quote.subtotal,
            discount: quote.discount,
            shipping: quote.shipping,
            giftCardAmount: quote.giftCardAmount,
            loyaltyDiscount: quote.loyaltyDiscount,
            loyaltyPointsUsed: quote.loyaltyPointsUsed,
            total: quote.total,
            couponId: quote.couponId ?? undefined,
            giftCardId: quote.giftCardId ?? undefined,
            items: {
              create: quote.items.map((line) => ({
                productId: line.productId,
                nameFa: line.nameFa,
                nameEn: line.nameEn,
                imageUrl: line.imageUrl ?? undefined,
                variantLabelFa: line.variantLabelFa ?? undefined,
                variantLabelEn: line.variantLabelEn ?? undefined,
                options: line.options as unknown as Prisma.InputJsonValue,
                unitPrice: line.unitPrice,
                quantity: line.quantity,
                lineTotal: line.lineTotal,
              })),
            },
            payment: {
              create: {
                gateway: payload.paymentMethod === "ONLINE" ? "zarinpal" : payload.paymentMethod === "CASH_ON_DELIVERY" ? "cash_on_delivery" : "pay_at_cafe",
                amount: quote.total,
                status: payload.paymentMethod === "ONLINE" ? "PENDING" : "UNPAID",
              },
            },
          },
          select: { id: true, orderNumber: true, total: true },
        });

        if (userId && quote.loyaltyPointsUsed > 0) {
          await tx.loyaltyTransaction.create({
            data: {
              userId,
              points: -quote.loyaltyPointsUsed,
              type: "REDEEM",
              reason: `استفاده در سفارش ${andar.orderNumber}`,
              orderId: andar.id,
            },
          });
        }

        for (const alert of lowStockAlerts) {
          await tx.notification.create({
            data: {
              audience: "ADMIN",
              type: "LOW_STOCK",
              titleFa: `هشدار موجودی: ${alert.nameFa}`,
              titleEn: `Low stock: ${alert.nameFa}`,
              bodyFa: `موجودی «${alert.nameFa}» به ${alert.stock} عدد رسید.`,
              bodyEn: `Stock for ${alert.nameFa} is down to ${alert.stock}.`,
              link: `/admin/products/${alert.productId}`,
            },
          });
        }

        return andar;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 15000 }
    );
  } catch (error) {
    if (error instanceof QuoteError) return { ok: false, message: error.message, field: error.field };
    if (error instanceof Prisma.PrismaClientKnownRequestError && (error.code === "P2034" || error.code === "P2002")) {
      return { ok: false, message: "سبد خرید هم‌زمان تغییر کرد. لطفاً دوباره تلاش کنید.", status: 409 };
    }
    console.error("[create-order]", error);
    return { ok: false, message: "ثبت سفارش با خطا مواجه شد. لطفاً دوباره تلاش کنید.", status: 500 };
  }

  // The order now exists as PENDING. Notify admin + customer.
  await Promise.allSettled([
    notifyAdmins({
      type: "NEW_ORDER",
      titleFa: "سفارش جدید ثبت شد",
      titleEn: "New order received",
      bodyFa: `سفارش ${created.orderNumber} به مبلغ ${created.total.toLocaleString("fa-IR")} تومان در انتظار بررسی است.`,
      bodyEn: `Order ${created.orderNumber} is awaiting review.`,
      link: `/admin/orders/${created.id}`,
      sms: false,
    }),
    notifyCustomer({
      userId,
      email: payload.customerEmail,
      phone: payload.customerPhone,
      type: "ORDER_CREATED",
      titleFa: "سفارش شما ثبت شد",
      titleEn: "Your order has been placed",
      bodyFa: `سفارش ${created.orderNumber} ثبت شد و پس از بررسی توسط کافه تایید می‌شود.`,
      bodyEn: `Order ${created.orderNumber} has been received and is awaiting confirmation.`,
      link: `/order/${created.orderNumber}?key=${accessToken}`,
      sms: false,
    }),
  ]);

  if (payload.paymentMethod !== "ONLINE") {
    return { ok: true, orderId: created.id, orderNumber: created.orderNumber, accessToken, total: created.total, requiresOnlinePayment: false };
  }

  // ── Online payment: request a real Zarinpal authority ───────────────
  const appUrl = (process.env.APP_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
  const payment = await requestZarinpalPayment({
    amountRial: created.total * 10,
    description: `پرداخت سفارش ${created.orderNumber} — کافه رویال`,
    callbackUrl: `${appUrl}/api/payments/zarinpal/callback?order=${created.id}`,
    mobile: payload.customerPhone,
    email: payload.customerEmail,
  });

  if (!payment.ok) {
    await prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({ where: { orderId: created.id }, data: { status: "FAILED", gatewayResponse: { error: payment.message } } });
      await tx.order.update({ where: { id: created.id }, data: { status: "CANCELLED", paymentStatus: "FAILED" } });
      await restoreOrderResources(tx, created.id);
    }).catch((e) => console.error("[create-order:rollback]", e));
    return {
      ok: false,
      message: `اتصال به درگاه پرداخت انجام نشد: ${payment.message} سفارش شما لغو شد و مبلغی کسر نشده است.`,
      status: 502,
      orderNumber: created.orderNumber,
      accessToken,
    };
  }

  await prisma.payment.updateMany({
    where: { orderId: created.id },
    data: { authority: payment.authority, status: "PENDING", gatewayResponse: { requestedAt: new Date().toISOString() } },
  });

  return {
    ok: true,
    orderId: created.id,
    orderNumber: created.orderNumber,
    accessToken,
    total: created.total,
    requiresOnlinePayment: true,
    paymentUrl: payment.paymentUrl,
  };
}

export { SHIPPING_FLAT };

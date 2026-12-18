import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, isErrorResponse, logActivity, requireAdmin } from "@/lib/api";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS, FULFILLMENT_LABELS } from "@/lib/constants";

const validDate = (s: string | null): s is string => Boolean(s && /^\d{4}-\d{2}-\d{2}$/.test(s));

function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  // Neutralize spreadsheet formula injection in text cells.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export async function GET(req: Request) {
  const admin = await requireAdmin("reports.view");
  if (isErrorResponse(admin)) return admin;
  const url = new URL(req.url);
  const now = new Date();
  const dstr = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const toParam = url.searchParams.get("to");
  const fromParam = url.searchParams.get("from");
  let to = validDate(toParam) ? toParam : dstr(now);
  let from = validDate(fromParam) ? fromParam : dstr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29));
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(new Date(`${to}T00:00:00`).getTime() + 86400000);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) return fail("بازه تاریخ معتبر نیست.", 400);
  if ((end.getTime() - start.getTime()) / 86400000 > 366) return fail("حداکثر بازه خروجی ۳۶۶ روز است.", 400);

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: start, lt: end } },
    orderBy: { createdAt: "asc" },
    include: { items: { select: { nameFa: true, quantity: true, unitPrice: true, lineTotal: true, variantLabelFa: true } }, coupon: { select: { code: true } } },
  });

  const headers = ["شماره سفارش", "تاریخ ثبت (ISO)", "نام مشتری", "موبایل", "ایمیل", "نوع تحویل", "وضعیت سفارش", "وضعیت پرداخت", "روش پرداخت", "جمع محصولات", "تخفیف", "هزینه ارسال", "تخفیف امتیاز", "کارت هدیه", "مبلغ کل", "کد تخفیف", "آدرس تحویل", "اقلام"];
  const rows = orders.map((o) => [
    o.orderNumber, o.createdAt.toISOString(), o.customerName, o.customerPhone, o.customerEmail ?? "",
    FULFILLMENT_LABELS[o.fulfillment]?.fa ?? o.fulfillment, ORDER_STATUS_LABELS[o.status]?.fa ?? o.status, PAYMENT_STATUS_LABELS[o.paymentStatus]?.fa ?? o.paymentStatus,
    PAYMENT_METHOD_LABELS[o.paymentMethod]?.fa ?? o.paymentMethod, o.subtotal, o.discount, o.shipping, o.loyaltyDiscount, o.giftCardAmount, o.total,
    o.coupon?.code ?? "", o.fulfillment === "PICKUP" ? "دریافت حضوری از کافه" : [o.deliveryProvince, o.deliveryCity, o.deliveryAddress, o.postalCode].filter(Boolean).join("، "),
    o.items.map((i) => `${i.nameFa}${i.variantLabelFa ? ` (${i.variantLabelFa})` : ""} ×${i.quantity}`).join(" | "),
  ]);
  const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
  await logActivity(admin.id, "EXPORT", "report", null, { from, to, count: orders.length }, req);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="royal-coffee-orders-${from}_${to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

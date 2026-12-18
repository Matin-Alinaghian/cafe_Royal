import type { Prisma } from "@prisma/client";
import {
  FREE_SHIPPING_THRESHOLD,
  LOYALTY_EARN_DIVISOR,
  LOYALTY_MAX_PERCENT,
  LOYALTY_POINT_VALUE,
  SHIPPING_FLAT,
} from "./constants";

export type QuoteItemInput = {
  productId: string;
  quantity: number;
  variantId?: string | null;
  optionChoiceIds?: string[];
};

export type QuoteInput = {
  items: QuoteItemInput[];
  fulfillment: "DELIVERY" | "PICKUP";
  couponCode?: string | null;
  giftCardCode?: string | null;
  useLoyalty?: boolean;
  userId?: string | null;
};

export type SelectedOption = {
  groupId: string;
  nameFa: string;
  nameEn: string;
  choiceId: string;
  labelFa: string;
  labelEn: string;
  priceDelta: number;
};

export type QuoteLine = {
  productId: string;
  nameFa: string;
  nameEn: string;
  imageUrl: string | null;
  variantId: string | null;
  variantLabelFa: string | null;
  variantLabelEn: string | null;
  options: SelectedOption[];
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type OrderQuote = {
  items: QuoteLine[];
  subtotal: number;
  discount: number;
  couponId: string | null;
  couponCode: string | null;
  shipping: number;
  freeShipping: boolean;
  giftCardId: string | null;
  giftCardAmount: number;
  loyaltyPointsUsed: number;
  loyaltyDiscount: number;
  total: number;
  pointsToEarn: number;
};

export class QuoteError extends Error {
  field?: string;
  constructor(message: string, field?: string) {
    super(message);
    this.name = "QuoteError";
    this.field = field;
  }
}

type Choice = { id?: string; labelFa?: string; labelEn?: string; priceDelta?: number };

export function parseChoices(raw: unknown): { id: string; labelFa: string; labelEn: string; priceDelta: number }[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c): c is Choice => Boolean(c) && typeof c === "object")
    .map((c, index) => ({
      id: typeof c.id === "string" && c.id ? c.id : `choice-${index}`,
      labelFa: typeof c.labelFa === "string" ? c.labelFa : "",
      labelEn: typeof c.labelEn === "string" ? c.labelEn : typeof c.labelFa === "string" ? c.labelFa : "",
      priceDelta: Number.isFinite(Number(c.priceDelta)) ? Math.max(0, Math.round(Number(c.priceDelta))) : 0,
    }));
}

/**
 * Authoritative server-side pricing. Never trust prices, discounts or totals sent by the client.
 * Throws QuoteError with a user-facing Persian message.
 */
export async function computeQuote(db: Prisma.TransactionClient, input: QuoteInput): Promise<OrderQuote> {
  if (!input.items.length) throw new QuoteError("سبد خرید شما خالی است.");
  if (input.items.length > 40) throw new QuoteError("تعداد اقلام سبد خرید بیش از حد مجاز است.");

  const ids = [...new Set(input.items.map((i) => i.productId))];
  const products = await db.product.findMany({
    where: { id: { in: ids }, isPublished: true },
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      variants: { orderBy: { sortOrder: "asc" } },
      options: { orderBy: { sortOrder: "asc" } },
    },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines: QuoteLine[] = [];

  for (const raw of input.items) {
    const quantity = Math.floor(Number(raw.quantity));
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 20) {
      throw new QuoteError("تعداد هر محصول باید بین ۱ تا ۲۰ باشد.");
    }
    const product = byId.get(raw.productId);
    if (!product) throw new QuoteError("یکی از محصولات سبد خرید یافت نشد یا در دسترس نیست.");
    if (product.stock < quantity) {
      throw new QuoteError(
        product.stock === 0
          ? `«${product.nameFa}» در حال حاضر موجود نیست.`
          : `از «${product.nameFa}» فقط ${product.stock} عدد موجود است.`
      );
    }

    let variantDelta = 0;
    let variantId: string | null = null;
    let variantLabelFa: string | null = null;
    let variantLabelEn: string | null = null;
    if (product.variants.length > 0) {
      const variant =
        (raw.variantId ? product.variants.find((v) => v.id === raw.variantId) : undefined) ??
        product.variants.find((v) => v.isDefault) ??
        product.variants[0];
      if (raw.variantId && !product.variants.some((v) => v.id === raw.variantId)) {
        throw new QuoteError(`گزینه انتخاب‌شده برای «${product.nameFa}» معتبر نیست.`, "items");
      }
      variantDelta = variant.priceDelta;
      variantId = variant.id;
      variantLabelFa = variant.labelFa;
      variantLabelEn = variant.labelEn;
    }

    const chosenIds = Array.isArray(raw.optionChoiceIds) ? [...new Set(raw.optionChoiceIds)] : [];
    const knownChoiceIds = new Set<string>();
    const selected: SelectedOption[] = [];

    for (const option of product.options) {
      const choices = parseChoices(option.choices);
      choices.forEach((c) => knownChoiceIds.add(c.id));
      const picked = choices.filter((c) => chosenIds.includes(c.id));
      if (picked.length > option.maxSelect) {
        throw new QuoteError(`حداکثر ${option.maxSelect} گزینه برای «${option.nameFa}» مجاز است.`, "items");
      }
      if (option.required && picked.length === 0) {
        throw new QuoteError(`انتخاب «${option.nameFa}» برای ${product.nameFa} الزامی است.`, "items");
      }
      for (const c of picked) {
        selected.push({
          groupId: option.id,
          nameFa: option.nameFa,
          nameEn: option.nameEn,
          choiceId: c.id,
          labelFa: c.labelFa,
          labelEn: c.labelEn,
          priceDelta: c.priceDelta,
        });
      }
    }
    for (const id of chosenIds) {
      if (!knownChoiceIds.has(id)) throw new QuoteError("گزینه‌های انتخابی محصول معتبر نیستند.", "items");
    }

    const base = product.discountPrice ?? product.price;
    const unitPrice = Math.max(0, base + variantDelta + selected.reduce((sum, s) => sum + s.priceDelta, 0));
    lines.push({
      productId: product.id,
      nameFa: product.nameFa,
      nameEn: product.nameEn,
      imageUrl: product.images[0]?.url ?? null,
      variantId,
      variantLabelFa,
      variantLabelEn,
      options: selected,
      unitPrice,
      quantity,
      lineTotal: unitPrice * quantity,
    });
  }

  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);

  // ── Coupon ────────────────────────────────────────────────────────
  let discount = 0;
  let couponId: string | null = null;
  let couponCode: string | null = null;
  const rawCoupon = input.couponCode?.trim().toUpperCase();
  if (rawCoupon) {
    const coupon = await db.coupon.findUnique({ where: { code: rawCoupon } });
    const now = new Date();
    if (!coupon || !coupon.isActive) throw new QuoteError("کد تخفیف معتبر نیست.", "couponCode");
    if (coupon.startsAt && coupon.startsAt > now) throw new QuoteError("این کد تخفیف هنوز فعال نشده است.", "couponCode");
    if (coupon.expiresAt && coupon.expiresAt < now) throw new QuoteError("مهلت استفاده از این کد تخفیف به پایان رسیده است.", "couponCode");
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      throw new QuoteError("ظرفیت استفاده از این کد تخفیف تکمیل شده است.", "couponCode");
    }
    if (subtotal < coupon.minOrder) {
      throw new QuoteError(`حداقل مبلغ سفارش برای این کد ${coupon.minOrder.toLocaleString("fa-IR")} تومان است.`, "couponCode");
    }
    if (input.userId) {
      const used = await db.order.count({
        where: { userId: input.userId, couponId: coupon.id, status: { notIn: ["CANCELLED", "REJECTED"] } },
      });
      if (used >= coupon.perUserLimit) {
        throw new QuoteError("شما قبلاً از این کد تخفیف استفاده کرده‌اید.", "couponCode");
      }
    } else if (coupon.perUserLimit === 1) {
      // Guests can still use public codes, but only once per checkout.
      // Per-user limits are enforced for logged-in customers.
    }
    if (coupon.type === "PERCENTAGE") {
      discount = Math.floor((subtotal * coupon.value) / 100);
      if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
    } else {
      discount = coupon.value;
    }
    discount = Math.max(0, Math.min(discount, subtotal));
    couponId = coupon.id;
    couponCode = coupon.code;
  }

  // ── Shipping ──────────────────────────────────────────────────────
  const afterDiscount = subtotal - discount;
  const freeShipping = input.fulfillment === "PICKUP" || afterDiscount >= FREE_SHIPPING_THRESHOLD;
  const shipping = input.fulfillment === "PICKUP" ? 0 : freeShipping ? 0 : SHIPPING_FLAT;

  // ── Loyalty points ────────────────────────────────────────────────
  let loyaltyPointsUsed = 0;
  let loyaltyDiscount = 0;
  if (input.useLoyalty && input.userId) {
    const user = await db.user.findUnique({ where: { id: input.userId }, select: { loyaltyPoints: true } });
    const available = user?.loyaltyPoints ?? 0;
    const beforeLoyalty = afterDiscount + shipping;
    const maxDiscount = Math.min(
      Math.floor((subtotal * LOYALTY_MAX_PERCENT) / LOYALTY_POINT_VALUE) * LOYALTY_POINT_VALUE,
      beforeLoyalty
    );
    loyaltyPointsUsed = Math.min(available, Math.floor(maxDiscount / LOYALTY_POINT_VALUE));
    loyaltyDiscount = loyaltyPointsUsed * LOYALTY_POINT_VALUE;
  }

  // ── Gift card ─────────────────────────────────────────────────────
  const beforeGiftCard = afterDiscount + shipping - loyaltyDiscount;
  let giftCardId: string | null = null;
  let giftCardAmount = 0;
  const rawGift = input.giftCardCode?.trim().toUpperCase();
  if (rawGift) {
    const card = await db.giftCard.findUnique({ where: { code: rawGift } });
    const now = new Date();
    if (!card || !card.isActive) throw new QuoteError("کد کارت هدیه معتبر نیست.", "giftCardCode");
    if (card.expiresAt && card.expiresAt < now) throw new QuoteError("مهلت استفاده از این کارت هدیه به پایان رسیده است.", "giftCardCode");
    if (card.balance <= 0) throw new QuoteError("موجودی این کارت هدیه صفر است.", "giftCardCode");
    giftCardAmount = Math.min(card.balance, Math.max(0, beforeGiftCard));
    giftCardId = card.id;
  }

  const total = Math.max(0, beforeGiftCard - giftCardAmount);
  const pointsToEarn = input.userId ? Math.floor(total / LOYALTY_EARN_DIVISOR) : 0;

  return {
    items: lines,
    subtotal,
    discount,
    couponId,
    couponCode,
    shipping,
    freeShipping,
    giftCardId,
    giftCardAmount,
    loyaltyPointsUsed,
    loyaltyDiscount,
    total,
    pointsToEarn,
  };
}

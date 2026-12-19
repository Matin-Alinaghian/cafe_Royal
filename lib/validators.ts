import { z } from "zod";
import { normalizePhone } from "./utils";

// ── Reusable fields ─────────────────────────────────────────────────

const emailField = z.string().trim().email("ایمیل معتبر نیست.").max(180).transform((v) => v.toLowerCase());

const optionalEmailField = z
  .union([z.literal(""), z.string().trim(), z.null()])
  .optional()
  .transform((value, ctx) => {
    if (!value) return null;
    const result = z.string().email("ایمیل معتبر نیست.").max(180).safeParse(value);
    if (!result.success) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "ایمیل وارد شده معتبر نیست." });
      return z.NEVER;
    }
    return result.data.toLowerCase();
  });

const phoneField = z
  .string()
  .trim()
  .min(1, "شماره موبایل الزامی است.")
  .transform((value, ctx) => {
    const normalized = normalizePhone(value);
    if (!normalized) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "شماره موبایل معتبر نیست (مثال: ۰۹۱۲۱۲۳۴۵۶۷)." });
      return z.NEVER;
    }
    return normalized;
  });

const optionalPhoneField = z
  .union([z.literal(""), z.string().trim(), z.null()])
  .optional()
  .transform((value, ctx) => {
    if (!value) return null;
    const normalized = normalizePhone(value);
    if (!normalized) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "شماره موبایل معتبر نیست (مثال: ۰۹۱۲۱۲۳۴۵۶۷)." });
      return z.NEVER;
    }
    return normalized;
  });

const passwordField = z
  .string()
  .min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد.")
  .max(100, "رمز عبور بیش از حد طولانی است.")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "رمز عبور باید شامل حرف و عدد باشد.");

const dateStringField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "تاریخ معتبر نیست.");
const optionalDateField = z
  .union([z.literal(""), z.string().trim(), z.null()])
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "تاریخ وارد شده معتبر نیست." });
      return z.NEVER;
    }
    return d;
  });

function nullishInt(min = 0, max = 100_000_000) {
  return z
    .union([z.number(), z.null(), z.undefined(), z.literal("")])
    .transform((v) => (v === "" || v === null || v === undefined ? null : Number(v)))
    .refine((v): v is number | null => v === null || (Number.isInteger(v) && v >= min && v <= max), "عدد وارد شده معتبر نیست.");
}

// ── Auth & account ──────────────────────────────────────────────────

export const registerSchema = z.object({
  name: z.string().trim().min(2, "نام باید حداقل ۲ کاراکتر باشد.").max(80),
  email: emailField,
  phone: optionalPhoneField,
  password: passwordField,
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "رمز عبور را وارد کنید.").max(100),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().min(2, "نام کاربری یا ایمیل را وارد کنید.").max(180).transform((v) => v.toLowerCase()),
  password: z.string().min(1, "رمز عبور را وارد کنید.").max(100),
});

export const forgotPasswordSchema = z.object({ email: emailField });

export const resetPasswordSchema = z.object({
  token: z.string().min(20, "لینک بازیابی معتبر نیست."),
  password: passwordField,
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "نام باید حداقل ۲ کاراکتر باشد.").max(80),
  phone: optionalPhoneField,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "رمز عبور فعلی را وارد کنید."),
  newPassword: passwordField,
});

export const addressSchema = z.object({
  label: z.string().trim().min(1, "عنوان آدرس الزامی است.").max(40),
  recipientName: z.string().trim().min(2, "نام گیرنده الزامی است.").max(80),
  phone: phoneField,
  province: z.string().trim().min(2, "استان الزامی است.").max(60),
  city: z.string().trim().min(2, "شهر الزامی است.").max(60),
  addressLine: z.string().trim().min(10, "آدرس کامل باید حداقل ۱۰ کاراکتر باشد.").max(400),
  postalCode: z.union([z.literal(""), z.string().trim().max(10)]).optional().transform((v) => v || null),
  isDefault: z.boolean().optional().default(false),
});

// ── Catalog ─────────────────────────────────────────────────────────

export const optionChoiceSchema = z.object({
  id: z.string().trim().min(1).max(60),
  labelFa: z.string().trim().min(1, "عنوان گزینه الزامی است.").max(60),
  labelEn: z.string().trim().min(1, "عنوان انگلیسی گزینه الزامی است.").max(60),
  priceDelta: z.number().int().min(0, "افزایش قیمت نمی‌تواند منفی باشد.").max(10_000_000),
});

export const productOptionSchema = z.object({
  nameFa: z.string().trim().min(1, "نام گروه گزینه‌ها الزامی است.").max(60),
  nameEn: z.string().trim().min(1, "نام انگلیسی گروه گزینه‌ها الزامی است.").max(60),
  type: z.enum(["SINGLE", "MULTIPLE"]),
  required: z.boolean().default(false),
  maxSelect: z.number().int().min(1).max(10),
  choices: z.array(optionChoiceSchema).min(1, "هر گروه گزینه باید حداقل یک انتخاب داشته باشد."),
});

export const productVariantSchema = z.object({
  labelFa: z.string().trim().min(1).max(60),
  labelEn: z.string().trim().min(1).max(60),
  priceDelta: z.number().int().min(0).max(10_000_000),
  isDefault: z.boolean().optional().default(false),
});

export const productImageSchema = z.object({
  url: z.string().trim().min(1, "آدرس تصویر الزامی است.").max(500),
  altFa: z.string().trim().max(150).optional().nullable(),
  altEn: z.string().trim().max(150).optional().nullable(),
});

export const productSchema = z
  .object({
    nameFa: z.string().trim().min(2, "نام فارسی محصول الزامی است.").max(120),
    nameEn: z.string().trim().min(2, "نام انگلیسی محصول الزامی است.").max(120),
    slug: z
      .string()
      .trim()
      .max(140)
      .regex(/^[a-z0-9\u0600-\u06FF]+(?:-[a-z0-9\u0600-\u06FF]+)*$/, "نامک فقط می‌تواند شامل حروف، اعداد و خط تیره باشد."),
    descriptionFa: z.string().trim().min(10, "توضیح فارسی باید حداقل ۱۰ کاراکتر باشد.").max(3000),
    descriptionEn: z.string().trim().min(10, "توضیح انگلیسی باید حداقل ۱۰ کاراکتر باشد.").max(3000),
    price: z.number().int().min(0, "قیمت نمی‌تواند منفی باشد.").max(1_000_000_000),
    discountPrice: nullishInt(0, 1_000_000_000),
    sku: z.string().trim().min(2, "کد SKU الزامی است.").max(40),
    stock: z.number().int().min(0, "موجودی نمی‌تواند منفی باشد.").max(100000),
    lowStockThreshold: z.number().int().min(0).max(10000),
    isFeatured: z.boolean().default(false),
    isPublished: z.boolean().default(true),
    tags: z.array(z.string().trim().min(1).max(30)).max(20).default([]),
    prepTimeMinutes: z.number().int().min(1, "زمان آماده‌سازی حداقل ۱ دقیقه است.").max(240),
    categoryId: z.string().min(1, "دسته‌بندی را انتخاب کنید."),
    images: z.array(productImageSchema).min(1, "حداقل یک تصویر برای محصول لازم است.").max(10),
    variants: z.array(productVariantSchema).max(10).default([]),
    options: z.array(productOptionSchema).max(10).default([]),
  })
  .superRefine((data, ctx) => {
    if (data.discountPrice !== null && data.discountPrice >= data.price) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["discountPrice"], message: "قیمت با تخفیف باید کمتر از قیمت اصلی باشد." });
    }
    if (data.slug.length < 2) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["slug"], message: "نامک محصول باید حداقل ۲ کاراکتر باشد." });
    }
  });

export const categorySchema = z.object({
  nameFa: z.string().trim().min(2, "نام فارسی دسته‌بندی الزامی است.").max(80),
  nameEn: z.string().trim().min(2, "نام انگلیسی دسته‌بندی الزامی است.").max(80),
  slug: z
    .string()
    .trim()
    .max(100)
    .regex(/^[a-z0-9\u0600-\u06FF]*(?:-[a-z0-9\u0600-\u06FF]+)*$/, "نامک دسته‌بندی معتبر نیست."),
  descriptionFa: z.string().trim().max(500).optional().nullable(),
  descriptionEn: z.string().trim().max(500).optional().nullable(),
  icon: z.string().trim().min(1).max(40).default("coffee"),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1, "امتیاز باید بین ۱ تا ۵ باشد.").max(5, "امتیاز باید بین ۱ تا ۵ باشد."),
  comment: z.string().trim().min(10, "متن نظر باید حداقل ۱۰ کاراکتر باشد.").max(1000, "متن نظر حداکثر ۱۰۰۰ کاراکتر است."),
});

// ── Checkout & orders ───────────────────────────────────────────────

export const checkoutItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(20),
  variantId: z.string().optional().nullable(),
  optionChoiceIds: z.array(z.string()).max(20).optional().default([]),
});

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "نام و نام خانوادگی را کامل وارد کنید.").max(100),
  customerPhone: phoneField,
  customerEmail: optionalEmailField,
  fulfillment: z.enum(["DELIVERY", "PICKUP"]),
  deliveryProvince: z.string().trim().max(60).optional().nullable(),
  deliveryCity: z.string().trim().max(60).optional().nullable(),
  deliveryAddress: z.string().trim().max(400).optional().nullable(),
  postalCode: z.string().trim().max(12).optional().nullable(),
  notes: z.string().trim().max(500, "توضیحات حداکثر ۵۰۰ کاراکتر است.").optional().nullable(),
  paymentMethod: z.enum(["ONLINE", "CASH_ON_DELIVERY", "PAY_AT_CAFE"]),
  items: z.array(checkoutItemSchema).min(1, "سبد خرید خالی است.").max(40),
  couponCode: z.string().trim().max(40).optional().nullable(),
  giftCardCode: z.string().trim().max(40).optional().nullable(),
  useLoyalty: z.boolean().optional().default(false),
});

export const quoteSchema = z.object({
  items: z.array(checkoutItemSchema).min(1, "سبد خرید خالی است.").max(40),
  fulfillment: z.enum(["DELIVERY", "PICKUP"]),
  couponCode: z.string().trim().max(40).optional().nullable(),
  giftCardCode: z.string().trim().max(40).optional().nullable(),
  useLoyalty: z.boolean().optional().default(false),
});

export const trackOrderSchema = z.object({
  orderNumber: z.string().trim().min(4, "شماره سفارش را وارد کنید.").max(40),
  phone: phoneField,
});

export const orderStatusUpdateSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED", "CANCELLED", "REJECTED"]).optional(),
  paymentStatus: z.enum(["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED", "CANCELLED"]).optional(),
});

// ── Reservations ────────────────────────────────────────────────────

export const reservationCreateSchema = z.object({
  customerName: z.string().trim().min(2, "نام و نام خانوادگی را کامل وارد کنید.").max(100),
  customerPhone: phoneField,
  customerEmail: optionalEmailField,
  date: dateStringField,
  timeSlot: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "ساعت انتخابی معتبر نیست."),
  partySize: z.number().int().min(1, "تعداد نفرات حداقل ۱ نفر است.").max(50),
  tableId: z.string().trim().optional().nullable(),
  specialRequests: z.string().trim().max(500, "توضیحات حداکثر ۵۰۰ کاراکتر است.").optional().nullable(),
});

export const reservationStatusSchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "CANCELLED", "COMPLETED", "NO_SHOW"]),
});

export const tableSchema = z.object({
  name: z.string().trim().min(1, "نام میز الزامی است.").max(40),
  zone: z.string().trim().max(60).optional().nullable(),
  capacity: z.number().int().min(1, "ظرفیت حداقل ۱ نفر است.").max(40),
  isActive: z.boolean().default(true),
});

export const reservationSettingsSchema = z.object({
  openTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "ساعت شروع معتبر نیست."),
  closeTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "ساعت پایان معتبر نیست."),
  slotIntervalMinutes: z.number().int().min(15, "فاصله زمانی حداقل ۱۵ دقیقه است.").max(240),
  maxGuestsPerSlot: z.number().int().min(1).max(500),
  maxGuestsPerReservation: z.number().int().min(1).max(100),
  tableSelectionEnabled: z.boolean(),
  advanceBookingDays: z.number().int().min(1).max(365),
  closedWeekdays: z.array(z.number().int().min(0).max(6)).max(7),
  holidays: z.array(dateStringField).max(200),
  blockedDates: z.array(dateStringField).max(200),
});

// ── Promotions ──────────────────────────────────────────────────────

export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "کد تخفیف حداقل ۳ کاراکتر است.")
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/, "کد تخفیف فقط می‌تواند شامل حروف انگلیسی، اعداد، خط تیره و زیرخط باشد.")
    .transform((v) => v.toUpperCase()),
  descriptionFa: z.string().trim().max(200).optional().nullable(),
  descriptionEn: z.string().trim().max(200).optional().nullable(),
  type: z.enum(["PERCENTAGE", "FIXED"]),
  value: z.number().int().min(1, "مقدار تخفیف باید بیشتر از صفر باشد.").max(100_000_000),
  minOrder: z.number().int().min(0).max(1_000_000_000).default(0),
  maxDiscount: nullishInt(0, 1_000_000_000),
  usageLimit: nullishInt(1, 1_000_000),
  perUserLimit: z.number().int().min(1).max(1000).default(1),
  startsAt: optionalDateField,
  expiresAt: optionalDateField,
  isActive: z.boolean().default(true),
}).superRefine((data, ctx) => {
  if (data.type === "PERCENTAGE" && data.value > 100) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["value"], message: "درصد تخفیف نمی‌تواند بیشتر از ۱۰۰ باشد." });
  }
});

export const giftCardSchema = z.object({
  code: z
    .string()
    .trim()
    .max(30)
    .regex(/^[A-Za-z0-9_-]*$/, "کد کارت هدیه فقط می‌تواند شامل حروف انگلیسی، اعداد، خط تیره و زیرخط باشد.")
    .optional()
    .transform((v) => (v ? v.toUpperCase() : "")),
  initialBalance: z.number().int().min(1000, "موجودی کارت هدیه حداقل ۱٬۰۰۰ تومان است.").max(1_000_000_000),
  isActive: z.boolean().default(true),
  expiresAt: optionalDateField,
  recipientEmail: optionalEmailField,
  senderName: z.string().trim().max(80).optional().nullable(),
  message: z.string().trim().max(300).optional().nullable(),
});

// ── Admins & roles ──────────────────────────────────────────────────

export const adminCreateSchema = z.object({
  name: z.string().trim().min(2, "نام مدیر الزامی است.").max(80),
  email: emailField,
  phone: optionalPhoneField,
  password: passwordField,
  roleId: z.string().min(1, "نقش مدیر را انتخاب کنید."),
  isActive: z.boolean().default(true),
});

export const adminUpdateSchema = z.object({
  name: z.string().trim().min(2, "نام مدیر الزامی است.").max(80),
  email: emailField,
  phone: optionalPhoneField,
  roleId: z.string().min(1, "نقش مدیر را انتخاب کنید."),
  isActive: z.boolean().default(true),
  password: z.union([z.literal(""), passwordField]).optional(),
});

export const rolePermissionsSchema = z.object({
  permissions: z.array(z.string()).max(100),
});

// ── Content & misc ──────────────────────────────────────────────────

export const cmsPageSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/, "نامک صفحه فقط با حروف انگلیسی کوچک و خط تیره باشد."),
  titleFa: z.string().trim().min(2, "عنوان فارسی الزامی است.").max(150),
  titleEn: z.string().trim().min(2, "عنوان انگلیسی الزامی است.").max(150),
  contentFa: z.string().trim().min(10, "متن فارسی صفحه الزامی است.").max(50000),
  contentEn: z.string().trim().min(10, "متن انگلیسی صفحه الزامی است.").max(50000),
  metaTitleFa: z.string().trim().max(180).optional().nullable(),
  metaTitleEn: z.string().trim().max(180).optional().nullable(),
  metaDescriptionFa: z.string().trim().max(320).optional().nullable(),
  metaDescriptionEn: z.string().trim().max(320).optional().nullable(),
  isPublished: z.boolean().default(true),
});

export const bannerSchema = z.object({
  titleFa: z.string().trim().min(2, "عنوان فارسی بنر الزامی است.").max(150),
  titleEn: z.string().trim().min(2, "عنوان انگلیسی بنر الزامی است.").max(150),
  subtitleFa: z.string().trim().max(300).optional().nullable(),
  subtitleEn: z.string().trim().max(300).optional().nullable(),
  imageUrl: z.string().trim().min(1, "تصویر بنر الزامی است.").max(500),
  link: z.string().trim().max(300).optional().nullable(),
  ctaFa: z.string().trim().max(60).optional().nullable(),
  ctaEn: z.string().trim().max(60).optional().nullable(),
  placement: z.string().trim().min(2).max(40).default("home_offer"),
  isActive: z.boolean().default(true),
});

export const navItemSchema = z.object({
  labelFa: z.string().trim().min(1, "عنوان فارسی الزامی است.").max(50),
  labelEn: z.string().trim().min(1, "عنوان انگلیسی الزامی است.").max(50),
  href: z.string().trim().min(1, "لینک الزامی است.").max(200),
  location: z.enum(["header", "footer"]).default("header"),
  isActive: z.boolean().default(true),
});

export const socialLinkSchema = z.object({
  platform: z.string().trim().min(1).max(30),
  url: z.string().trim().max(300).refine((v) => /^(https?:\/\/|sms:|tel:|mailto:)/i.test(v), "آدرس شبکه اجتماعی باید با http یا https شروع شود."),
  isActive: z.boolean().default(true),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "نام شما الزامی است.").max(80),
  email: optionalEmailField,
  phone: optionalPhoneField,
  subject: z.string().trim().max(150).optional().nullable(),
  message: z.string().trim().min(10, "متن پیام باید حداقل ۱۰ کاراکتر باشد.").max(2000),
});

export const newsletterSchema = z.object({ email: emailField });

export const localeSchema = z.object({ locale: z.enum(["fa", "en"]) });

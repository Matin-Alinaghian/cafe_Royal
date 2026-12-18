export const SITE_NAME = "Royal Coffee";
export const SITE_NAME_FA = "کافه رویال";
export const CURRENCY = "تومان";

export const SHIPPING_FLAT = 25000;
export const FREE_SHIPPING_THRESHOLD = 500000;

export const LOYALTY_POINT_VALUE = 1000; // 1 point = 1,000 Toman
export const LOYALTY_EARN_DIVISOR = 10000; // 1 point per 10,000 Toman paid
export const LOYALTY_MAX_PERCENT = 0.3; // max 30% of subtotal

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const PERMISSIONS = [
  { code: "dashboard.view", group: "dashboard", labelFa: "مشاهده داشبورد", labelEn: "View dashboard" },
  { code: "products.manage", group: "catalog", labelFa: "مدیریت محصولات", labelEn: "Manage products" },
  { code: "categories.manage", group: "catalog", labelFa: "مدیریت دسته‌بندی‌ها", labelEn: "Manage categories" },
  { code: "orders.manage", group: "sales", labelFa: "مدیریت سفارش‌ها", labelEn: "Manage orders" },
  { code: "reservations.manage", group: "reservations", labelFa: "مدیریت رزروها و میزها", labelEn: "Manage reservations & tables" },
  { code: "cms.manage", group: "content", labelFa: "مدیریت محتوا و تنظیمات سایت", labelEn: "Manage CMS & site settings" },
  { code: "coupons.manage", group: "sales", labelFa: "مدیریت کدهای تخفیف و کارت هدیه", labelEn: "Manage coupons & gift cards" },
  { code: "reviews.manage", group: "content", labelFa: "مدیریت نظرات مشتریان", labelEn: "Moderate reviews" },
  { code: "customers.view", group: "customers", labelFa: "مشاهده مشتریان", labelEn: "View customers" },
  { code: "reports.view", group: "sales", labelFa: "مشاهده گزارش‌های فروش", labelEn: "View sales reports" },
  { code: "admins.manage", group: "administration", labelFa: "مدیریت مدیران و نقش‌ها", labelEn: "Manage admins & roles" },
  { code: "activity.view", group: "administration", labelFa: "مشاهده گزارش فعالیت", labelEn: "View activity log" },
] as const;

export const ROLE_DEFINITIONS = [
  {
    code: "SUPER_ADMIN",
    nameFa: "مدیر ارشد",
    nameEn: "Super Admin",
    description: "دسترسی کامل به تمام بخش‌ها و مدیریت مدیران",
    permissions: ["*"],
  },
  {
    code: "STORE_MANAGER",
    nameFa: "مدیر فروشگاه",
    nameEn: "Store Manager",
    description: "مدیریت محصولات، سفارش‌ها، مشتریان و گزارش‌ها",
    permissions: ["dashboard.view", "products.manage", "categories.manage", "orders.manage", "coupons.manage", "reviews.manage", "customers.view", "reports.view"],
  },
  {
    code: "ORDER_MANAGER",
    nameFa: "مدیر سفارش‌ها",
    nameEn: "Order Manager",
    description: "پردازش و پیگیری سفارش‌ها",
    permissions: ["dashboard.view", "orders.manage", "customers.view"],
  },
  {
    code: "RESERVATION_MANAGER",
    nameFa: "مدیر رزرو",
    nameEn: "Reservation Manager",
    description: "مدیریت میزها، رزروها و ساعات کاری",
    permissions: ["dashboard.view", "reservations.manage", "customers.view"],
  },
  {
    code: "CONTENT_MANAGER",
    nameFa: "مدیر محتوا",
    nameEn: "Content Manager",
    description: "مدیریت محتوای سایت، منو و تصاویر",
    permissions: ["dashboard.view", "cms.manage", "products.manage", "categories.manage", "reviews.manage"],
  },
] as const;

export type PermissionCode = (typeof PERMISSIONS)[number]["code"] | "*";

export const ORDER_STATUS_LABELS: Record<string, { fa: string; en: string; color: string }> = {
  PENDING: { fa: "در انتظار تایید", en: "Pending", color: "amber" },
  CONFIRMED: { fa: "تایید شده", en: "Confirmed", color: "blue" },
  PREPARING: { fa: "در حال آماده‌سازی", en: "Preparing", color: "purple" },
  READY: { fa: "آماده تحویل", en: "Ready", color: "teal" },
  OUT_FOR_DELIVERY: { fa: "در حال ارسال", en: "Out for delivery", color: "cyan" },
  DELIVERED: { fa: "تحویل شده", en: "Delivered", color: "green" },
  COMPLETED: { fa: "تکمیل شده", en: "Completed", color: "green" },
  CANCELLED: { fa: "لغو شده", en: "Cancelled", color: "red" },
  REJECTED: { fa: "رد شده", en: "Rejected", color: "red" },
};

export const PAYMENT_STATUS_LABELS: Record<string, { fa: string; en: string; color: string }> = {
  UNPAID: { fa: "پرداخت نشده", en: "Unpaid", color: "gray" },
  PENDING: { fa: "در انتظار پرداخت", en: "Awaiting payment", color: "amber" },
  PAID: { fa: "پرداخت شده", en: "Paid", color: "green" },
  FAILED: { fa: "ناموفق", en: "Failed", color: "red" },
  REFUNDED: { fa: "بازگشت وجه", en: "Refunded", color: "blue" },
  CANCELLED: { fa: "لغو شده", en: "Cancelled", color: "gray" },
};

export const PAYMENT_METHOD_LABELS: Record<string, { fa: string; en: string }> = {
  ONLINE: { fa: "پرداخت آنلاین (زرین‌پال)", en: "Online payment (Zarinpal)" },
  CASH_ON_DELIVERY: { fa: "پرداخت نقدی هنگام تحویل", en: "Cash on delivery" },
  PAY_AT_CAFE: { fa: "پرداخت در کافه هنگام تحویل", en: "Pay at café" },
};

export const RESERVATION_STATUS_LABELS: Record<string, { fa: string; en: string; color: string }> = {
  PENDING: { fa: "در انتظار تایید", en: "Pending", color: "amber" },
  APPROVED: { fa: "تایید شده", en: "Approved", color: "green" },
  REJECTED: { fa: "رد شده", en: "Rejected", color: "red" },
  CANCELLED: { fa: "لغو شده", en: "Cancelled", color: "gray" },
  COMPLETED: { fa: "انجام شده", en: "Completed", color: "blue" },
  NO_SHOW: { fa: "عدم حضور", en: "No-show", color: "red" },
};

export const REVIEW_STATUS_LABELS: Record<string, { fa: string; en: string; color: string }> = {
  PENDING: { fa: "در انتظار بررسی", en: "Pending", color: "amber" },
  APPROVED: { fa: "تایید شده", en: "Approved", color: "green" },
  REJECTED: { fa: "رد شده", en: "Rejected", color: "red" },
};

export const FULFILLMENT_LABELS: Record<string, { fa: string; en: string }> = {
  DELIVERY: { fa: "ارسال به آدرس", en: "Delivery" },
  PICKUP: { fa: "دریافت حضوری از کافه", en: "Pickup at café" },
};

export const WEEKDAYS_FA = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];
// JS getDay(): 0=Sunday ... 6=Saturday. Labels in Persian for each JS weekday index:
export const JS_WEEKDAYS_FA = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];
export const JS_WEEKDAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

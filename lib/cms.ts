import { cache } from "react";
import { prisma } from "./prisma";

export type ThemeSettings = {
  espresso: string;
  darkBrown: string;
  coffee: string;
  caramel: string;
  amber: string;
  cream: string;
};

export type HomeSettings = {
  heroEyebrowFa: string;
  heroEyebrowEn: string;
  heroTitleFa: string;
  heroTitleAccentFa: string;
  heroTitleEn: string;
  heroTitleAccentEn: string;
  heroSubtitleFa: string;
  heroSubtitleEn: string;
  heroImage: string;
  heroImageAltFa: string;
  heroImageAltEn: string;
  menuTitleFa: string;
  menuTitleEn: string;
  menuSubtitleFa: string;
  menuSubtitleEn: string;
  bestTitleFa: string;
  bestTitleEn: string;
  bestSubtitleFa: string;
  bestSubtitleEn: string;
  offersTitleFa: string;
  offersTitleEn: string;
  offersSubtitleFa: string;
  offersSubtitleEn: string;
  aboutTitleFa: string;
  aboutTitleEn: string;
  aboutTextFa: string;
  aboutTextEn: string;
  whyTitleFa: string;
  whyTitleEn: string;
  whySubtitleFa: string;
  whySubtitleEn: string;
  testimonialsTitleFa: string;
  testimonialsTitleEn: string;
  galleryTitleFa: string;
  galleryTitleEn: string;
  gallerySubtitleFa: string;
  gallerySubtitleEn: string;
  ctaTitleFa: string;
  ctaTitleEn: string;
  ctaTextFa: string;
  ctaTextEn: string;
  newsletterTitleFa: string;
  newsletterTitleEn: string;
  newsletterTextFa: string;
  newsletterTextEn: string;
};

export type ContactSettings = {
  phone: string;
  email: string;
  addressFa: string;
  addressEn: string;
  hoursFa: string;
  hoursEn: string;
  mapUrl: string;
  whatsapp: string;
};

export type FooterSettings = {
  aboutFa: string;
  aboutEn: string;
  copyrightFa: string;
  copyrightEn: string;
};

export type SeoSettings = {
  titleFa: string;
  titleEn: string;
  descriptionFa: string;
  descriptionEn: string;
  keywords: string;
  ogImage: string;
};

export type AboutSettings = {
  titleFa: string;
  titleEn: string;
  subtitleFa: string;
  subtitleEn: string;
  storyFa: string;
  storyEn: string;
  story2Fa: string;
  story2En: string;
  image: string;
};

export type Highlight = { icon: string; titleFa: string; titleEn: string; textFa: string; textEn: string };
export type GalleryItem = { image: string; captionFa: string; captionEn: string; link?: string };

export type SiteSettings = {
  theme: ThemeSettings;
  home: HomeSettings;
  contact: ContactSettings;
  footer: FooterSettings;
  seo: SeoSettings;
  about: AboutSettings;
  highlights: Highlight[];
  gallery: GalleryItem[];
};

export type SettingKey = keyof SiteSettings;

export const DEFAULT_SETTINGS: SiteSettings = {
  theme: {
    espresso: "#160D08",
    darkBrown: "#2B170E",
    coffee: "#59351F",
    caramel: "#C47B36",
    amber: "#E9A15A",
    cream: "#F1E5D6",
  },
  home: {
    heroEyebrowFa: "کافه رویال • تجربه‌ای فراتر از قهوه",
    heroEyebrowEn: "Royal Coffee • Beyond an ordinary cup",
    heroTitleFa: "قهوه‌ای",
    heroTitleAccentFa: "فراتر از انتظار...",
    heroTitleEn: "Coffee",
    heroTitleAccentEn: "beyond expectation...",
    heroSubtitleFa:
      "تجربه‌ای بی‌نظیر از طعم، آرامش و لذت در کافه رویال؛ با دانه‌های منتخب جهان و هنر باریستاهای ما.",
    heroSubtitleEn:
      "An exceptional blend of taste, calm and pleasure at Royal Coffee — single-origin beans and the craft of our baristas.",
    heroImage: "/images/hero-coffee.webp",
    heroImageAltFa: "فنجان قهوه لاته رویال با طراحی هنری روی میز چوبی تیره",
    heroImageAltEn: "Royal Coffee latte with latte art on a dark wooden table",
    menuTitleFa: "منوی ما",
    menuTitleEn: "Our Menu",
    menuSubtitleFa: "دسته‌بندی مورد نظر خود را انتخاب کنید",
    menuSubtitleEn: "Pick a category and find your favourite",
    bestTitleFa: "پرفروش‌ترین‌های رویال",
    bestTitleEn: "Royal Best Sellers",
    bestSubtitleFa: "محبوب‌ترین طعم‌ها از نگاه مهمانان ما",
    bestSubtitleEn: "The flavours our guests love most",
    offersTitleFa: "پیشنهادهای ویژه رویال",
    offersTitleEn: "Royal Special Offers",
    offersSubtitleFa: "طعم‌های محبوب با تخفیفی که فقط در کافه رویال پیدا می‌کنید",
    offersSubtitleEn: "Limited-time prices on guest favourites",
    aboutTitleFa: "جایی که هر فنجان، یک تجربه است",
    aboutTitleEn: "Where every cup is an experience",
    aboutTextFa:
      "کافه رویال از دل عشق به قهوه متولد شد؛ جایی که دانه‌های منتخب از بهترین مزارع جهان، با وسواس رُست می‌شوند و در فضایی گرم و لوکس به دست شما می‌رسند. ما به جزئیات اهمیت می‌دهیم؛ از دمای شیر تا انتخاب موسیقی.",
    aboutTextEn:
      "Royal Coffee was born from a love of coffee. Selected beans from the world's finest farms are roasted with care and served in a warm, luxurious space. We obsess over details — from milk temperature to the music.",
    whyTitleFa: "چرا کافه رویال؟",
    whyTitleEn: "Why Royal Coffee?",
    whySubtitleFa: "تعادلی میان کیفیت، سلیقه و آرامش",
    whySubtitleEn: "A balance of quality, taste and calm",
    testimonialsTitleFa: "مشتریان درباره ما چه می‌گویند؟",
    testimonialsTitleEn: "What our guests say",
    galleryTitleFa: "لحظه‌های رویال در اینستاگرام",
    galleryTitleEn: "Royal moments on Instagram",
    gallerySubtitleFa: "ما را در اینستاگرام دنبال کنید و لحظه‌های قهوه‌ای‌تان را به اشتراک بگذارید",
    gallerySubtitleEn: "Follow us on Instagram and share your coffee moments",
    ctaTitleFa: "تجربه‌ای متفاوت در دنیای قهوه",
    ctaTitleEn: "A different coffee experience",
    ctaTextFa: "با ما، لحظات خاص‌تری را تجربه کنید.",
    ctaTextEn: "Make your moments more special with us.",
    newsletterTitleFa: "عضویت در خبرنامه",
    newsletterTitleEn: "Join our newsletter",
    newsletterTextFa: "برای دریافت تخفیف‌ها و پیشنهادهای ویژه، ایمیل خود را وارد کنید.",
    newsletterTextEn: "Enter your email for exclusive offers and new menu updates.",
  },
  contact: {
    phone: "09140456877 / 09130897486",
    email: "matinmatin11111385@gmail.com",
    addressFa: "اصفهان، چهارباغ، جنب هتل عباسی",
    addressEn: "Isfahan, Chaharbagh, next to Abbasi Hotel",
    hoursFa: "هر روز، ۸ صبح تا ۱۱ شب",
    hoursEn: "Every day, 8:00 AM – 11:00 PM",
    mapUrl: "https://maps.google.com/?q=Isfahan+Chaharbagh+Abbasi+Hotel",
    whatsapp: "989140456877",
  },
  footer: {
    aboutFa: "کافه رویال، خانه‌ای برای عاشقان قهوه؛ با دانه‌های تازه رُست‌شده، دسرهای دست‌ساز و فضایی گرم برای لحظه‌های خوب.",
    aboutEn: "Royal Coffee is a home for coffee lovers — freshly roasted beans, handmade desserts and a warm space for good moments.",
    copyrightFa: "© ۲۰۲۶ کافه رویال. تمامی حقوق محفوظ است.",
    copyrightEn: "© 2026 Royal Coffee. All rights reserved.",
  },
  seo: {
    titleFa: "کافه رویال | قهوه‌ای فراتر از انتظار",
    titleEn: "Royal Coffee | Taste the Royal Life",
    descriptionFa: "کافه رویال؛ سفارش آنلاین قهوه تخصصی، دسرهای دست‌ساز و رزرو میز در یک فضای لوکس. تجربه‌ای بی‌نظیر از طعم، آرامش و لذت.",
    descriptionEn: "Royal Coffee — order specialty coffee and handmade desserts online, or reserve a table in our luxurious café.",
    keywords: "کافه رویال, قهوه تخصصی, رزرو میز کافه, سفارش آنلاین قهوه, دسر دست‌ساز, Royal Coffee, Tehran cafe",
    ogImage: "/images/hero-coffee.webp",
  },
  about: {
    titleFa: "داستان کافه رویال",
    titleEn: "The Royal Coffee story",
    subtitleFa: "از یک فنجان ساده تا یک تجربه به‌یادماندنی",
    subtitleEn: "From a simple cup to an unforgettable experience",
    storyFa:
      "کافه رویال در سال ۱۳۹۲ با یک رؤیای ساده آغاز شد: اینکه هر کسی بتواند در قلب شهر، طعم یک قهوه واقعاً خوب را تجربه کند. ما با دانه‌های تک‌خاستگاه از اتیوپی، کلمبیا و برزیل شروع کردیم و امروز با افتخار میزبان هزاران مهمان وفادار هستیم.\n\nدر رویال، هر فنجان با دست و با دقت دم می‌شود. شیرینی‌ها هر روز صبح در آشپزخانه خودمان پخته می‌شوند و تیم ما همیشه لبخند به لب دارد. فضای کافه با چوب گرم، نورهای کهربایی و موسیقی ملایم طراحی شده تا بتوانید از روزمرگی فاصله بگیرید.",
    storyEn:
      "Royal Coffee began in 2013 with a simple dream: everyone should be able to taste truly great coffee in the heart of the city. We started with single-origin beans from Ethiopia, Colombia and Brazil, and today we proudly welcome thousands of loyal guests.\n\nAt Royal, every cup is brewed by hand and with care. Our pastries are baked fresh each morning in our own kitchen, and our team always welcomes you with a smile. Warm wood, amber light and soft music make our space a place to step away from the everyday.",
    story2Fa:
      "امروز کافه رویال تنها یک کافه نیست؛ یک جامعه از دوستداران قهوه است. ما کارگاه‌های آموزش باریستا برگزار می‌کنیم، از کشاورزان کوچک حمایت می‌کنیم و هر فصل منوی خود را با الهام از طعم‌های تازه به‌روز می‌کنیم.",
    story2En:
      "Today Royal Coffee is more than a café; it is a community of coffee lovers. We host barista workshops, support smallholder farmers and refresh our menu each season with fresh inspiration.",
    image: "/images/interior.webp",
  },
  highlights: [
    { icon: "truck", titleFa: "ارسال سریع", titleEn: "Fast delivery", textFa: "در کمترین زمان، تازه به دست شما می‌رسد", textEn: "Fresh at your door in no time" },
    { icon: "shield", titleFa: "پرداخت امن", titleEn: "Secure payment", textFa: "با خیال راحت پرداخت کنید", textEn: "Pay with complete confidence" },
    { icon: "calendar", titleFa: "رزرو آسان", titleEn: "Easy reservation", textFa: "میز خود را به رزرو کنید", textEn: "Reserve your table in seconds" },
    { icon: "coffee", titleFa: "دانه‌های تخصصی", titleEn: "Specialty beans", textFa: "رُست تازه از بهترین مزارع جهان", textEn: "Freshly roasted from the world's best farms" },
    { icon: "award", titleFa: "باریستای حرفه‌ای", titleEn: "Expert baristas", textFa: "سال‌ها تجربه در هنر دم‌آوری", textEn: "Years of craft in every pour" },
    { icon: "heart", titleFa: "فضایی گرم و لوکس", titleEn: "Warm, luxurious space", textFa: "طراحی شده برای لحظه‌های خوب", textEn: "Designed for good moments" },
  ],
  gallery: [
    { image: "/images/latte.webp", captionFa: "آیس لاته کارامل", captionEn: "Iced caramel latte", link: "" },
    { image: "/images/cappuccino.webp", captionFa: "هنر باریستا", captionEn: "Barista art", link: "" },
    { image: "/images/interior.webp", captionFa: "فضای کافه رویال", captionEn: "Inside Royal Coffee", link: "" },
    { image: "/images/cheesecake.webp", captionFa: "چیزکیک شکلاتی", captionEn: "Chocolate cheesecake", link: "" },
    { image: "/images/mojito.webp", captionFa: "موهیتو توت فرنگی", captionEn: "Strawberry mojito", link: "" },
    { image: "/images/croissant.webp", captionFa: "کروسان تازه", captionEn: "Fresh croissant", link: "" },
  ],
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/** Load all CMS settings from DB, merged with defaults. Falls back to defaults if DB is unavailable. */
async function _getSiteSettings(): Promise<SiteSettings> {
  const merged: SiteSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  try {
    const rows = await prisma.siteSetting.findMany();
    for (const row of rows) {
      const key = row.key as SettingKey;
      if (!(key in merged)) continue;
      if (Array.isArray(merged[key])) {
        if (Array.isArray(row.value)) (merged[key] as unknown) = row.value;
      } else if (isPlainObject(row.value)) {
        (merged[key] as unknown) = { ...(merged[key] as object), ...row.value };
      }
    }
  } catch (error) {
    console.error("[cms] could not load settings, using defaults", error);
  }
  return merged;
}

export async function saveSetting(key: SettingKey, value: unknown): Promise<void> {
  await prisma.siteSetting.upsert({
    where: { key },
    update: { value: value as object },
    create: { key, value: value as object },
  });
}

export const CMS_SECTIONS: { key: SettingKey; label: string; description: string }[] = [
  { key: "home", label: "صفحه اصلی", description: "تیترها، متن‌ها و تصویر هیرو" },
  { key: "about", label: "درباره ما", description: "داستان کافه و تصویر صفحه درباره ما" },
  { key: "contact", label: "تماس و اطلاعات کافه", description: "تلفن، ایمیل، آدرس، ساعات کاری" },
  { key: "footer", label: "فوتر", description: "متن معرفی و کپی‌رایت" },
  { key: "seo", label: "سئو", description: "عنوان، توضیحات و تصویر اشتراک‌گذاری" },
  { key: "highlights", label: "ویژگی‌ها", description: "کارت‌های «چرا رویال» و پنل اعتماد هیرو" },
  { key: "gallery", label: "گالری اینستاگرام", description: "تصاویر و کپشن‌های گالری" },
  { key: "theme", label: "رنگ‌بندی برند", description: "پالت اصلی سایت" },
];

// Dedupe CMS setting queries inside a single request (root layout, site layout, page and metadata).
export const getSiteSettings = cache(_getSiteSettings);

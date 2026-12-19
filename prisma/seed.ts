import { PrismaClient, type OrderStatus, type PaymentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_SETTINGS } from "../lib/cms";
import { PERMISSIONS, ROLE_DEFINITIONS } from "../lib/constants";

const prisma = new PrismaClient();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

function dateOnly(offsetDays = 0): Date {
  const now = new Date();
  const tehran = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const d = new Date(`${tehran}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d;
}
function daysAgo(days: number, hour = 14): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 30, 0, 0);
  return d;
}

async function seedRbac() {
  for (const p of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: p.code },
      update: { group: p.group, labelFa: p.labelFa, labelEn: p.labelEn },
      create: { code: p.code, group: p.group, labelFa: p.labelFa, labelEn: p.labelEn },
    });
  }
  const allPermissions = await prisma.permission.findMany();
  for (const def of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { code: def.code },
      update: { nameFa: def.nameFa, nameEn: def.nameEn, description: def.description },
      create: { code: def.code, nameFa: def.nameFa, nameEn: def.nameEn, description: def.description, isSystem: true },
    });
    const codes: readonly string[] = def.permissions;
    const permissionIds = allPermissions.filter((p) => codes.includes("*") || codes.includes(p.code)).map((p) => p.id);
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    if (permissionIds.length) {
      await prisma.rolePermission.createMany({ data: permissionIds.map((permissionId) => ({ roleId: role.id, permissionId })) });
    }
  }

  const adminPasswordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const admins = [
    { name: "مدیر ارشد رویال", email: (process.env.ADMIN_EMAIL || "admin@royalcoffee.ir").toLowerCase(), role: "SUPER_ADMIN" },
    { name: "مدیر فروشگاه", email: "store@royalcoffee.ir", role: "STORE_MANAGER" },
    { name: "مدیر سفارش‌ها", email: "orders@royalcoffee.ir", role: "ORDER_MANAGER" },
    { name: "مدیر رزرو", email: "reservations@royalcoffee.ir", role: "RESERVATION_MANAGER" },
    { name: "مدیر محتوا", email: "content@royalcoffee.ir", role: "CONTENT_MANAGER" },
  ];
  for (const a of admins) {
    const role = await prisma.role.findUniqueOrThrow({ where: { code: a.role } });
    const existing = await prisma.adminUser.findUnique({ where: { email: a.email } });
    if (!existing) {
      await prisma.adminUser.create({
        data: { name: a.name, email: a.email, passwordHash: adminPasswordHash, roleId: role.id, isActive: true },
      });
    }
  }
  console.log("✓ RBAC, permissions and admin accounts");
}

type SeedProduct = {
  slug: string; nameFa: string; nameEn: string; descriptionFa: string; descriptionEn: string;
  price: number; discountPrice?: number; sku: string; stock: number; isFeatured?: boolean;
  tags: string[]; prepTimeMinutes: number; category: string; image: string;
  variants?: { labelFa: string; labelEn: string; priceDelta: number; isDefault?: boolean }[];
  options?: { nameFa: string; nameEn: string; type: "SINGLE" | "MULTIPLE"; required?: boolean; maxSelect: number; choices: { id: string; labelFa: string; labelEn: string; priceDelta: number }[] }[];
};

async function seedCatalog() {
  const categories = [
    { slug: "coffee", nameFa: "قهوه‌ها", nameEn: "Coffee", descriptionFa: "قهوه‌های تخصصی با دانه‌های تازه رُست‌شده", descriptionEn: "Specialty coffee from freshly roasted beans", icon: "coffee", sortOrder: 1 },
    { slug: "cold-drinks", nameFa: "نوشیدنی‌ها", nameEn: "Cold Drinks", descriptionFa: "نوشیدنی‌های خنک و طراوت‌بخش", descriptionEn: "Refreshing cold drinks", icon: "cup-soda", sortOrder: 2 },
    { slug: "desserts", nameFa: "دسرها", nameEn: "Desserts", descriptionFa: "دسرهای دست‌ساز روز", descriptionEn: "Fresh handmade desserts", icon: "cake-slice", sortOrder: 3 },
    { slug: "sandwiches", nameFa: "ساندویچ‌ها", nameEn: "Sandwiches", descriptionFa: "ساندویچ‌های تازه و مقوی", descriptionEn: "Fresh and hearty sandwiches", icon: "sandwich", sortOrder: 4 },
    { slug: "breakfast", nameFa: "صبحانه", nameEn: "Breakfast", descriptionFa: "شروعی دلچسب برای روز شما", descriptionEn: "A delicious start to your day", icon: "croissant", sortOrder: 5 },
  ];
  const catMap = new Map<string, string>();
  for (const c of categories) {
    const cat = await prisma.category.upsert({ where: { slug: c.slug }, update: c, create: c });
    catMap.set(c.slug, cat.id);
  }

  const products: SeedProduct[] = [
    {
      slug: "iced-caramel-latte", nameFa: "آیس لاته کارامل", nameEn: "Iced Caramel Latte",
      descriptionFa: "دو شات اسپرسو تک‌خاستگاه با شیر سرد، یخ‌های شفاف و سس کارامل خانگی؛ نوشیدنی محبوب تابستان‌های رویال.",
      descriptionEn: "Two shots of single-origin espresso with cold milk, clear ice and house-made caramel sauce — a Royal summer favourite.",
      price: 95000, sku: "RC-COLD-001", stock: 48, isFeatured: true, tags: ["پرفروش", "کارامل", "خنک"], prepTimeMinutes: 4, category: "cold-drinks", image: "/images/latte.webp",
      variants: [{ labelFa: "تک شات", labelEn: "Single shot", priceDelta: 0, isDefault: true }, { labelFa: "دبل شات", labelEn: "Double shot", priceDelta: 18000 }],
      options: [
        { nameFa: "نوع شیر", nameEn: "Milk", type: "SINGLE", required: true, maxSelect: 1, choices: [
          { id: "milk-regular", labelFa: "شیر معمولی", labelEn: "Regular milk", priceDelta: 0 },
          { id: "milk-almond", labelFa: "شیر بادام", labelEn: "Almond milk", priceDelta: 15000 },
          { id: "milk-lactose-free", labelFa: "شیر بدون لاکتوز", labelEn: "Lactose-free milk", priceDelta: 12000 },
        ] },
        { nameFa: "سیروپ اضافه", nameEn: "Extra syrup", type: "MULTIPLE", required: false, maxSelect: 2, choices: [
          { id: "syrup-caramel", labelFa: "کارامل", labelEn: "Caramel", priceDelta: 8000 },
          { id: "syrup-vanilla", labelFa: "وانیل", labelEn: "Vanilla", priceDelta: 8000 },
          { id: "syrup-hazelnut", labelFa: "فندق", labelEn: "Hazelnut", priceDelta: 8000 },
        ] },
      ],
    },
    {
      slug: "classic-cappuccino", nameFa: "کاپوچینو کلاسیک", nameEn: "Classic Cappuccino",
      descriptionFa: "تعادلی بی‌نقص از اسپرسو غنی، شیر بخارداده و فوم مخملی با طراحی هنری باریستا.",
      descriptionEn: "A perfect balance of rich espresso, steamed milk and velvety foam finished with barista art.",
      price: 85000, sku: "RC-COF-001", stock: 60, isFeatured: true, tags: ["پرفروش", "کلاسیک"], prepTimeMinutes: 5, category: "coffee", image: "/images/cappuccino.webp",
      variants: [{ labelFa: "متوسط", labelEn: "Medium", priceDelta: 0, isDefault: true }, { labelFa: "بزرگ", labelEn: "Large", priceDelta: 15000 }],
      options: [
        { nameFa: "نوع شیر", nameEn: "Milk", type: "SINGLE", required: true, maxSelect: 1, choices: [
          { id: "milk-regular", labelFa: "شیر معمولی", labelEn: "Regular milk", priceDelta: 0 },
          { id: "milk-oat", labelFa: "شیر جو", labelEn: "Oat milk", priceDelta: 18000 },
          { id: "milk-almond", labelFa: "شیر بادام", labelEn: "Almond milk", priceDelta: 15000 },
        ] },
        { nameFa: "افزودنی", nameEn: "Extras", type: "MULTIPLE", required: false, maxSelect: 2, choices: [
          { id: "extra-shot", labelFa: "یک شات اضافه", labelEn: "Extra shot", priceDelta: 12000 },
          { id: "extra-cocoa", labelFa: "پودر کاکائو", labelEn: "Cocoa dusting", priceDelta: 5000 },
        ] },
      ],
    },
    {
      slug: "chocolate-cheesecake", nameFa: "چیزکیک شکلاتی", nameEn: "Chocolate Cheesecake",
      descriptionFa: "چیزکیک خامه‌ای با شکلات تلخ ۷۰٪، لایه بیسکویت کره‌ای و گاناش شکلاتی درخشان.",
      descriptionEn: "Creamy cheesecake with 70% dark chocolate, a buttery biscuit base and glossy chocolate ganache.",
      price: 120000, discountPrice: 99000, sku: "RC-DES-001", stock: 18, isFeatured: true, tags: ["پیشنهاد ویژه", "شکلاتی", "دست‌ساز"], prepTimeMinutes: 3, category: "desserts", image: "/images/cheesecake.webp",
      options: [
        { nameFa: "تاپینگ", nameEn: "Topping", type: "MULTIPLE", required: false, maxSelect: 2, choices: [
          { id: "topping-sauce", labelFa: "سس شکلات اضافه", labelEn: "Extra chocolate sauce", priceDelta: 10000 },
          { id: "topping-icecream", labelFa: "بستنی وانیلی", labelEn: "Vanilla ice cream", priceDelta: 18000 },
        ] },
      ],
    },
    {
      slug: "strawberry-mojito", nameFa: "موهیتو توت فرنگی", nameEn: "Strawberry Mojito",
      descriptionFa: "ترکیبی خنک از توت فرنگی تازه، تمشک، نعناع، لیمو و آب گازدار؛ بدون کافئین و پرانرژی.",
      descriptionEn: "A refreshing mix of fresh strawberry, raspberry, mint, lime and sparkling water. Caffeine-free.",
      price: 80000, sku: "RC-COLD-002", stock: 35, isFeatured: true, tags: ["خنک", "میوه‌ای", "بدون کافئین"], prepTimeMinutes: 4, category: "cold-drinks", image: "/images/mojito.webp",
      options: [
        { nameFa: "میزان یخ", nameEn: "Ice level", type: "SINGLE", required: false, maxSelect: 1, choices: [
          { id: "ice-regular", labelFa: "معمولی", labelEn: "Regular", priceDelta: 0 },
          { id: "ice-less", labelFa: "یخ کمتر", labelEn: "Less ice", priceDelta: 0 },
          { id: "ice-none", labelFa: "بدون یخ", labelEn: "No ice", priceDelta: 0 },
        ] },
      ],
    },
    {
      slug: "double-espresso", nameFa: "اسپرسو دبل", nameEn: "Double Espresso",
      descriptionFa: "دو شات غلیظ از دانه‌های برزیل و اتیوپی با کرمای طلایی و نت‌های شکلات و کارامل.",
      descriptionEn: "Two intense shots from Brazilian and Ethiopian beans with golden crema and notes of chocolate and caramel.",
      price: 65000, sku: "RC-COF-002", stock: 80, tags: ["تلخ", "انرژی‌زا"], prepTimeMinutes: 2, category: "coffee", image: "/images/espresso.webp",
    },
    {
      slug: "butter-croissant", nameFa: "کروسان کره‌ای", nameEn: "Butter Croissant",
      descriptionFa: "کروسان لایه‌لایه و ترد که هر صبح با کره فرانسوی تازه در آشپزخانه رویال پخته می‌شود.",
      descriptionEn: "Flaky, layered croissant baked fresh every morning with French butter in the Royal kitchen.",
      price: 55000, sku: "RC-BRE-001", stock: 24, tags: ["صبحانه", "تازه"], prepTimeMinutes: 3, category: "breakfast", image: "/images/croissant.webp",
      options: [
        { nameFa: "همراه", nameEn: "Served with", type: "MULTIPLE", required: false, maxSelect: 2, choices: [
          { id: "side-butter", labelFa: "کره و مربای خانگی", labelEn: "Butter & house jam", priceDelta: 12000 },
          { id: "side-nutella", labelFa: "شکلات فندقی", labelEn: "Hazelnut spread", priceDelta: 15000 },
        ] },
      ],
    },
    {
      slug: "royal-club-sandwich", nameFa: "ساندویچ کلاب رویال", nameEn: "Royal Club Sandwich",
      descriptionFa: "سینه مرغ گریل‌شده، پنیر گودا، کاهو، گوجه و سس مخصوص رویال در نان تست آرتیزان.",
      descriptionEn: "Grilled chicken breast, gouda, lettuce, tomato and Royal's signature sauce on artisan toasted bread.",
      price: 165000, discountPrice: 145000, sku: "RC-SAN-001", stock: 14, isFeatured: true, tags: ["پیشنهاد ویژه", "پرفروش", "ناهار"], prepTimeMinutes: 12, category: "sandwiches", image: "/images/sandwich.webp",
      options: [
        { nameFa: "میزان ادویه", nameEn: "Spice level", type: "SINGLE", required: true, maxSelect: 1, choices: [
          { id: "spice-mild", labelFa: "ملایم", labelEn: "Mild", priceDelta: 0 },
          { id: "spice-hot", labelFa: "تند", labelEn: "Hot", priceDelta: 0 },
        ] },
        { nameFa: "افزودنی", nameEn: "Extras", type: "MULTIPLE", required: false, maxSelect: 2, choices: [
          { id: "extra-cheese", labelFa: "پنیر بیشتر", labelEn: "Extra cheese", priceDelta: 18000 },
          { id: "extra-fries", labelFa: "سیب‌زمینی سرخ‌کرده", labelEn: "Side fries", priceDelta: 35000 },
        ] },
      ],
    },
    {
      slug: "flat-white", nameFa: "فلت وایت", nameEn: "Flat White",
      descriptionFa: "اسپرسو ریسترتو با میکروفوم مخملی شیر؛ غنی، لطیف و بدون تلخی اضافه.",
      descriptionEn: "Ristretto espresso with velvety microfoam milk; rich, smooth and never bitter.",
      price: 92000, sku: "RC-COF-003", stock: 45, tags: ["ملایم", "اسپشیالتی"], prepTimeMinutes: 4, category: "coffee", image: "/images/flat-white.webp",
      variants: [{ labelFa: "متوسط", labelEn: "Medium", priceDelta: 0, isDefault: true }, { labelFa: "بزرگ", labelEn: "Large", priceDelta: 14000 }],
    },
    {
      slug: "fudge-brownie", nameFa: "براونی فاج", nameEn: "Fudge Brownie",
      descriptionFa: "براونی شکلاتی نرم و خیس با گردو و سس شکلات گرم؛ بهترین همراه قهوه شما.",
      descriptionEn: "Soft, fudgy chocolate brownie with walnuts and warm chocolate sauce — the perfect coffee companion.",
      price: 98000, sku: "RC-DES-002", stock: 20, tags: ["شکلاتی", "دست‌ساز"], prepTimeMinutes: 4, category: "desserts", image: "/images/brownie.webp",
    },
    {
      slug: "iced-americano", nameFa: "آیس آمریکانو", nameEn: "Iced Americano",
      descriptionFa: "دو شات اسپرسو با آب سرد و یخ، همراه با پوست پرتقال برای عطری تازه.",
      descriptionEn: "Two espresso shots over cold water and ice with a twist of orange peel.",
      price: 78000, sku: "RC-COLD-003", stock: 50, tags: ["خنک", "بدون شیر"], prepTimeMinutes: 3, category: "cold-drinks", image: "/images/iced-americano.webp",
    },
    {
      slug: "royal-latte", nameFa: "لاته رویال", nameEn: "Royal Latte",
      descriptionFa: "امضای کافه رویال؛ اسپرسو مخملی با شیر بخارداده، سس کارامل و کمی نمک دریا که طعم را کامل می‌کند.",
      descriptionEn: "The Royal signature: velvety espresso, steamed milk, caramel sauce and a touch of sea salt.",
      price: 110000, discountPrice: 95000, sku: "RC-COF-004", stock: 42, isFeatured: true, tags: ["پیشنهاد ویژه", "امضای رویال"], prepTimeMinutes: 5, category: "coffee", image: "/images/hero-coffee.webp",
      variants: [{ labelFa: "متوسط", labelEn: "Medium", priceDelta: 0, isDefault: true }, { labelFa: "بزرگ", labelEn: "Large", priceDelta: 16000 }],
      options: [
        { nameFa: "نوع شیر", nameEn: "Milk", type: "SINGLE", required: true, maxSelect: 1, choices: [
          { id: "milk-regular", labelFa: "شیر معمولی", labelEn: "Regular milk", priceDelta: 0 },
          { id: "milk-oat", labelFa: "شیر جو", labelEn: "Oat milk", priceDelta: 18000 },
        ] },
      ],
    },
    {
      slug: "mocha-royal", nameFa: "موکا رویال", nameEn: "Royal Mocha",
      descriptionFa: "اسپرسوی غنی با شکلات تلخ، شیر بخارداده و خامه فرم‌گرفته؛ لایه‌ای از شکلات در هر جرعه.",
      descriptionEn: "Rich espresso with dark chocolate, steamed milk and whipped cream — a velvety chocolate treat in every sip.",
      price: 108000, sku: "RC-COF-005", stock: 40, tags: ["شکلاتی", "محبوب"], prepTimeMinutes: 5, category: "coffee", image: "/images/mocha.webp",
      variants: [{ labelFa: "متوسط", labelEn: "Medium", priceDelta: 0, isDefault: true }, { labelFa: "بزرگ", labelEn: "Large", priceDelta: 15000 }],
      options: [
        { nameFa: "نوع شیر", nameEn: "Milk", type: "SINGLE", required: true, maxSelect: 1, choices: [
          { id: "milk-regular", labelFa: "شیر معمولی", labelEn: "Regular milk", priceDelta: 0 },
          { id: "milk-oat", labelFa: "شیر جو", labelEn: "Oat milk", priceDelta: 18000 },
        ] },
      ],
    },
    {
      slug: "turkish-coffee", nameFa: "قهوه ترک", nameEn: "Turkish Coffee",
      descriptionFa: "قهوه ترک دم‌کرده به روش سنتی در جذوه مسی با کف غلیظ و عطر هل؛ همراه با یک شیرینی سنتی سرو می‌شود.",
      descriptionEn: "Traditional Turkish coffee brewed in a copper cezve with thick foam and cardamom aroma, served with a sweet bite.",
      price: 58000, sku: "RC-COF-006", stock: 55, tags: ["سنتی", "تلخ"], prepTimeMinutes: 6, category: "coffee", image: "/images/turkish-coffee.webp",
      options: [
        { nameFa: "شیرینی همراه", nameEn: "Served with", type: "SINGLE", required: false, maxSelect: 1, choices: [
          { id: "side-chocolate", labelFa: "شکلات تلخ", labelEn: "Dark chocolate", priceDelta: 8000 },
          { id: "side-date", labelFa: "خرما", labelEn: "Medjool date", priceDelta: 6000 },
        ] },
      ],
    },
    {
      slug: "iced-matcha-latte", nameFa: "آیس ماچا لاته", nameEn: "Iced Matcha Latte",
      descriptionFa: "ماچای تشریفاتی ژاپنی با شیر سرد و یخ؛ خنک، لطیف و سرشار از آنتی‌اکسیدان.",
      descriptionEn: "Ceremonial-grade Japanese matcha with cold milk and ice — smooth, refreshing and rich in antioxidants.",
      price: 98000, sku: "RC-COLD-004", stock: 36, tags: ["ماچا", "خنک"], prepTimeMinutes: 4, category: "cold-drinks", image: "/images/matcha.webp",
      options: [
        { nameFa: "نوع شیر", nameEn: "Milk", type: "SINGLE", required: true, maxSelect: 1, choices: [
          { id: "milk-regular", labelFa: "شیر معمولی", labelEn: "Regular milk", priceDelta: 0 },
          { id: "milk-oat", labelFa: "شیر جو", labelEn: "Oat milk", priceDelta: 18000 },
        ] },
      ],
    },
    {
      slug: "peach-iced-tea", nameFa: "آیس تی هلو", nameEn: "Peach Iced Tea",
      descriptionFa: "چای سرد دم‌کشیده با پوره هلو، لیمو و یخ؛ خنک، میوه‌ای و بدون شربت مصنوعی.",
      descriptionEn: "Cold-brewed tea with peach purée, lemon and plenty of ice — fruity and free of artificial syrups.",
      price: 72000, sku: "RC-COLD-005", stock: 60, tags: ["میوه‌ای", "خنک"], prepTimeMinutes: 3, category: "cold-drinks", image: "/images/iced-tea.webp",
    },
    {
      slug: "mint-lemonade", nameFa: "لیموناد نعناع", nameEn: "Mint Lemonade",
      descriptionFa: "لیموی تازه فشرده با نعناع کوبیده، شربت سبک و یخ؛ ترش و خنک برای روزهای گرم.",
      descriptionEn: "Freshly squeezed lemon with muddled mint, light syrup and ice — tart, cool and revitalizing.",
      price: 68000, sku: "RC-COLD-006", stock: 58, tags: ["خنک", "نعناع"], prepTimeMinutes: 3, category: "cold-drinks", image: "/images/lemonade.webp",
    },
    {
      slug: "tiramisu-royal", nameFa: "تیرامیسو رویال", nameEn: "Royal Tiramisu",
      descriptionFa: "لایه‌های بیسکویت ساوویاردی خیسانده در اسپرسو، خامه ماسکارپونه و پودر کاکائوی تلخ؛ دسر کلاسیک ایتالیایی با امضای رویال.",
      descriptionEn: "Espresso-soaked savoiardi layers with mascarpone cream and dark cocoa — the classic Italian dessert with a Royal signature.",
      price: 125000, sku: "RC-DES-003", stock: 16, isFeatured: true, tags: ["امضای رویال", "قهوه‌ای"], prepTimeMinutes: 3, category: "desserts", image: "/images/tiramisu.webp",
    },
    {
      slug: "carrot-walnut-cake", nameFa: "کیک هویج و گردو", nameEn: "Carrot & Walnut Cake",
      descriptionFa: "کیک هویج مرطوب با گردو، ادویه‌های گرم و فراستینگ پنیر خامه‌ای.",
      descriptionEn: "Moist carrot cake with walnuts, warm spices and cream cheese frosting.",
      price: 95000, sku: "RC-DES-004", stock: 18, tags: ["گردو", "خانگی"], prepTimeMinutes: 3, category: "desserts", image: "/images/carrot-cake.webp",
    },
    {
      slug: "berry-panna-cotta", nameFa: "پاناکوتای توت‌فرنگی", nameEn: "Berry Panna Cotta",
      descriptionFa: "پاناکوتای لطیف وانیلی با سس توت‌فرنگی و تمشک تازه؛ دسری سبک برای پایان یک وعده.",
      descriptionEn: "Silky vanilla panna cotta with strawberry-raspberry compote — a light finish to any meal.",
      price: 105000, sku: "RC-DES-005", stock: 14, tags: ["میوه‌ای", "سبک"], prepTimeMinutes: 3, category: "desserts", image: "/images/panna-cotta.webp",
    },
    {
      slug: "cinnamon-roll", nameFa: "رول دارچینی", nameEn: "Cinnamon Roll",
      descriptionFa: "رول دارچینی گرم با خمیر نرم، لایه‌های کره‌ای و گلیز وانیلی که هر روز تازه پخته می‌شود.",
      descriptionEn: "Warm cinnamon roll with soft dough, buttery swirls and vanilla glaze, baked fresh daily.",
      price: 72000, sku: "RC-DES-006", stock: 24, tags: ["دارچینی", "تازه"], prepTimeMinutes: 4, category: "desserts", image: "/images/cinnamon-roll.webp",
    },
    {
      slug: "grilled-chicken-panini", nameFa: "پانینی مرغ گریل", nameEn: "Grilled Chicken Panini",
      descriptionFa: "سینه مرغ گریل‌شده با پنیر موزارلا، گوجه خشک‌شده و پستو روی نان چیاباتا ترد و داغ.",
      descriptionEn: "Grilled chicken breast with mozzarella, sun-dried tomato and pesto on hot, crispy ciabatta.",
      price: 178000, discountPrice: 158000, sku: "RC-SAN-002", stock: 12, isFeatured: true, tags: ["پیشنهاد ویژه", "گریل"], prepTimeMinutes: 10, category: "sandwiches", image: "/images/panini.webp",
      options: [
        { nameFa: "میزان ادویه", nameEn: "Spice level", type: "SINGLE", required: true, maxSelect: 1, choices: [
          { id: "spice-mild", labelFa: "ملایم", labelEn: "Mild", priceDelta: 0 },
          { id: "spice-hot", labelFa: "تند", labelEn: "Hot", priceDelta: 0 },
        ] },
        { nameFa: "افزودنی", nameEn: "Extras", type: "MULTIPLE", required: false, maxSelect: 2, choices: [
          { id: "extra-cheese", labelFa: "پنیر بیشتر", labelEn: "Extra cheese", priceDelta: 18000 },
          { id: "extra-fries", labelFa: "سیب‌زمینی سرخ‌کرده", labelEn: "Side fries", priceDelta: 35000 },
        ] },
      ],
    },
    {
      slug: "tuna-melt", nameFa: "ساندویچ تن ماهی ذوب‌شده", nameEn: "Tuna Melt Sandwich",
      descriptionFa: "تن ماهی با سس مایونز خانگی، ذرت شیرین و پنیر چدار ذوب‌شده روی نان سوردو تازه.",
      descriptionEn: "Tuna with house-made mayo, sweet corn and melted cheddar on fresh sourdough.",
      price: 148000, sku: "RC-SAN-003", stock: 15, tags: ["دریایی", "پنیری"], prepTimeMinutes: 9, category: "sandwiches", image: "/images/tuna-melt.webp",
    },
    {
      slug: "turkey-avocado-sandwich", nameFa: "ساندویچ بوقلمون و آووکادو", nameEn: "Turkey & Avocado Sandwich",
      descriptionFa: "گوشت بوقلمون دودی، آووکادوی خامه‌ای، کاهو و سس خردل عسلی در نان سبوس‌دار تازه.",
      descriptionEn: "Smoked turkey, creamy avocado, lettuce and honey-mustard dressing on fresh whole-grain bread.",
      price: 185000, sku: "RC-SAN-004", stock: 10, tags: ["پروتئینی", "تازه"], prepTimeMinutes: 10, category: "sandwiches", image: "/images/turkey-sandwich.webp",
    },
    {
      slug: "caprese-pesto-sandwich", nameFa: "ساندویچ کاپرزه با پستو", nameEn: "Caprese Pesto Sandwich",
      descriptionFa: "گوجه تازه، پنیر موزارلا، ریحان و سس پستوی خانگی در نان فوکاچیا؛ طعمی تازه از ایتالیا.",
      descriptionEn: "Fresh tomato, mozzarella, basil and house pesto on focaccia — a fresh taste of Italy.",
      price: 135000, sku: "RC-SAN-005", stock: 16, tags: ["گیاهی", "ایتالیایی"], prepTimeMinutes: 8, category: "sandwiches", image: "/images/caprese-sandwich.webp",
    },
    {
      slug: "roast-beef-sandwich", nameFa: "ساندویچ رست‌بیف", nameEn: "Roast Beef Sandwich",
      descriptionFa: "رست‌بیف ورقه‌ای با پنیر سوئیسی، پیاز کاراملی و سس مخصوص روی نان تست آرتیزان.",
      descriptionEn: "Sliced roast beef with Swiss cheese, caramelized onion and signature sauce on artisan toast.",
      price: 198000, sku: "RC-SAN-006", stock: 10, tags: ["گوشتی", "خانگی"], prepTimeMinutes: 11, category: "sandwiches", image: "/images/roast-beef.webp",
    },
    {
      slug: "avocado-toast", nameFa: "تست آووکادو و تخم‌مرغ", nameEn: "Avocado & Egg Toast",
      descriptionFa: "نان سوردو تست‌شده با آووکادوی له‌شده، تخم‌مرغ، دانه‌های کنجد و فلفل قرمز تازه.",
      descriptionEn: "Toasted sourdough topped with smashed avocado, egg, sesame seeds and chili flakes.",
      price: 145000, sku: "RC-BRE-002", stock: 15, tags: ["آووکادو", "مغذی"], prepTimeMinutes: 8, category: "breakfast", image: "/images/avocado-toast.webp",
      options: [
        { nameFa: "نوع تخم‌مرغ", nameEn: "Egg style", type: "SINGLE", required: true, maxSelect: 1, choices: [
          { id: "egg-poached", labelFa: "آب‌پز", labelEn: "Poached", priceDelta: 0 },
          { id: "egg-fried", labelFa: "نیمرو", labelEn: "Fried", priceDelta: 0 },
        ] },
      ],
    },
    {
      slug: "mushroom-omelette", nameFa: "املت قارچ و پنیر", nameEn: "Mushroom & Cheese Omelette",
      descriptionFa: "املت پفکی با قارچ تفت‌داده، پنیر چدار و ریحان تازه؛ همراه با نان تست.",
      descriptionEn: "Fluffy omelette with sautéed mushrooms, cheddar and fresh herbs, served with toast.",
      price: 128000, sku: "RC-BRE-003", stock: 20, tags: ["تخم‌مرغ", "پنیری"], prepTimeMinutes: 9, category: "breakfast", image: "/images/omelette.webp",
    },
    {
      slug: "honey-butter-pancakes", nameFa: "پنکیک عسل و کره", nameEn: "Honey Butter Pancakes",
      descriptionFa: "پنکیک‌های پفکی و نرم با کره آب‌شده، عسل طبیعی و توت‌های تازه.",
      descriptionEn: "Fluffy pancakes with melted butter, natural honey and fresh berries.",
      price: 115000, sku: "RC-BRE-004", stock: 22, tags: ["شیرین", "محبوب"], prepTimeMinutes: 8, category: "breakfast", image: "/images/pancakes.webp",
    },
    {
      slug: "granola-yogurt-bowl", nameFa: "کاسه ماست، گرانولا و میوه", nameEn: "Yogurt Granola Bowl",
      descriptionFa: "ماست یونانی با گرانولای ترد خانگی، میوه‌های فصل و کمی عسل.",
      descriptionEn: "Greek yogurt with house-made crunchy granola, seasonal fruit and honey.",
      price: 98000, sku: "RC-BRE-005", stock: 25, tags: ["سبک", "مغذی"], prepTimeMinutes: 4, category: "breakfast", image: "/images/granola-bowl.webp",
    },
    {
      slug: "french-toast", nameFa: "نان تست فرانسوی", nameEn: "French Toast",
      descriptionFa: "نان بریوش خیسانده در خامه و دارچین، سرخ‌شده تا طلایی با شکر قهوه‌ای و میوه تازه.",
      descriptionEn: "Brioche soaked in cream and cinnamon, griddled golden with powdered sugar and fresh fruit.",
      price: 122000, discountPrice: 108000, sku: "RC-BRE-006", stock: 18, tags: ["پیشنهاد ویژه", "شیرین"], prepTimeMinutes: 8, category: "breakfast", image: "/images/french-toast.webp",
    },
  ];

  for (const p of products) {
    const categoryId = catMap.get(p.category);
    if (!categoryId) continue;
    const base = {
      nameFa: p.nameFa, nameEn: p.nameEn, descriptionFa: p.descriptionFa, descriptionEn: p.descriptionEn,
      price: p.price, discountPrice: p.discountPrice ?? null, sku: p.sku, stock: p.stock,
      lowStockThreshold: 5, isFeatured: p.isFeatured ?? false, isPublished: true, tags: p.tags,
      prepTimeMinutes: p.prepTimeMinutes, categoryId,
    };
    const product = await prisma.product.upsert({ where: { slug: p.slug }, update: base, create: { slug: p.slug, ...base } });
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    await prisma.productImage.create({ data: { productId: product.id, url: p.image, altFa: p.nameFa, altEn: p.nameEn, sortOrder: 0 } });
    await prisma.productVariant.deleteMany({ where: { productId: product.id } });
    if (p.variants?.length) {
      await prisma.productVariant.createMany({ data: p.variants.map((v, i) => ({ productId: product.id, labelFa: v.labelFa, labelEn: v.labelEn, priceDelta: v.priceDelta, isDefault: v.isDefault ?? i === 0, sortOrder: i })) });
    }
    await prisma.productOption.deleteMany({ where: { productId: product.id } });
    for (const [i, o] of (p.options ?? []).entries()) {
      await prisma.productOption.create({ data: { productId: product.id, nameFa: o.nameFa, nameEn: o.nameEn, type: o.type, required: o.required ?? false, maxSelect: o.maxSelect, choices: o.choices, sortOrder: i } });
    }
  }

  // Approved reviews (real DB records; admin can moderate more)
  const reviewCount = await prisma.review.count();
  if (reviewCount === 0) {
    const reviews: { slug: string; authorName: string; rating: number; comment: string }[] = [
      { slug: "iced-caramel-latte", authorName: "نگار احمدی", rating: 5, comment: "بهترین آیس لاته‌ای که تا حالا خوردم! طعم کارامل کاملاً طبیعی و متعادل بود." },
      { slug: "classic-cappuccino", authorName: "امیر رضایی", rating: 5, comment: "فوم مخملی و هنر باریستا فوق‌العاده. فضای کافه هم واقعاً آرامش‌بخش است." },
      { slug: "chocolate-cheesecake", authorName: "سارا محمدی", rating: 5, comment: "چیزکیک شکلاتی بی‌نظیر بود؛ نه زیادی شیرین و نه سنگین. حتماً دوباره سفارش می‌دهم." },
      { slug: "strawberry-mojito", authorName: "مهسا کریمی", rating: 4, comment: "خنک و تازه با توت‌فرنگی‌های واقعی. برای بعدازظهرهای گرم عالیه." },
      { slug: "royal-club-sandwich", authorName: "علی نادری", rating: 5, comment: "ساندویچ کلاب بسیار خوش‌طعم و سیرکننده بود. نان تست تازه و سس مخصوص عالی." },
      { slug: "royal-latte", authorName: "پریسا شریفی", rating: 5, comment: "لاته رویال امضای کافه است؛ ترکیب کارامل و نمک دریا واقعاً خاص و دلچسب است." },
      { slug: "double-espresso", authorName: "حسین مرادی", rating: 4, comment: "کرِمای طلایی و عطر فوق‌العاده. برای عاشقان قهوه تلخ انتخاب ایده‌آلی است." },
    ];
    for (const r of reviews) {
      const product = await prisma.product.findUnique({ where: { slug: r.slug } });
      if (product) await prisma.review.create({ data: { productId: product.id, authorName: r.authorName, rating: r.rating, comment: r.comment, status: "APPROVED" } });
    }
  }
  console.log("✓ Catalog, customization options and reviews");
}

async function seedSettings() {
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await prisma.siteSetting.upsert({ where: { key }, update: { value: value as object }, create: { key, value: value as object } });
  }

  const pages = [
    {
      slug: "privacy",
      titleFa: "حریم خصوصی",
      titleEn: "Privacy Policy",
      contentFa: "کافه رویال به حفاظت از اطلاعات شخصی شما متعهد است. اطلاعاتی که هنگام ثبت سفارش، رزرو میز یا ساخت حساب کاربری وارد می‌کنید تنها برای پردازش سفارش، هماهنگی رزرو و بهبود تجربه شما استفاده می‌شود.\n\nما اطلاعات کارت بانکی شما را ذخیره نمی‌کنیم. پرداخت‌های آنلاین از طریق درگاه امن زرین‌پال انجام می‌شود و تایید پرداخت صرفاً در سرور ما و با ارتباط مستقیم با درگاه انجام می‌گیرد.\n\nاطلاعات شما با هیچ شخص ثالثی برای مقاصد تبلیغاتی به اشتراک گذاشته نمی‌شود. برای دریافت یا حذف اطلاعات خود می‌توانید از طریق صفحه تماس با ما پیام بفرستید.",
      contentEn: "Royal Coffee is committed to protecting your personal information. The details you enter when placing an order, reserving a table or creating an account are used only to process orders, coordinate reservations and improve your experience.\n\nWe never store raw card details. Online payments are handled by Zarinpal's secure gateway, and payment verification happens only on our server through a direct gateway call.\n\nWe do not share your information with third parties for marketing. You can contact us through the contact page to request or delete your data.",
      metaTitleFa: "حریم خصوصی | کافه رویال", metaTitleEn: "Privacy Policy | Royal Coffee",
      metaDescriptionFa: "نحوه استفاده و حفاظت از اطلاعات شخصی شما در کافه رویال.", metaDescriptionEn: "How Royal Coffee collects and protects your personal data.",
    },
    {
      slug: "terms",
      titleFa: "قوانین و مقررات",
      titleEn: "Terms & Conditions",
      contentFa: "با ثبت سفارش در کافه رویال، شما با پردازش آن توسط تیم ما مطابق جزئیات انتخابی موافقت می‌کنید. سفارش‌ها پس از تایید کافه وارد مرحله آماده‌سازی می‌شوند و زمان تقریبی آماده‌سازی برای هر محصول در صفحه آن درج شده است.\n\nلغو سفارش پیش از شروع آماده‌سازی امکان‌پذیر است. برای سفارش‌های پرداخت‌شده آنلاین، در صورت رد سفارش توسط کافه، مبلغ به‌صورت کامل از طریق درگاه بازگردانده می‌شود.\n\nرزرو میز تا زمان تایید کافه قطعی نیست. در صورت تاخیر بیش از ۱۵ دقیقه، میز ممکن است به مهمان دیگری واگذار شود. لطفاً در صورت نیاز به لغو رزرو، هرچه زودتر با ما تماس بگیرید.\n\nامتیازهای باشگاه وفاداری پس از پرداخت سفارش محاسبه می‌شوند و در صورت لغو یا رد سفارش، امتیاز استفاده‌شده به حساب شما بازمی‌گردد.",
      contentEn: "By placing an order at Royal Coffee you agree that our team will prepare it exactly as selected. Orders enter preparation after café confirmation; estimated preparation times are shown on each product page.\n\nOrders can be cancelled before preparation starts. If the café rejects a paid order, the full amount is returned through the gateway.\n\nReservations are not guaranteed until approved by the café. If you arrive more than 15 minutes late, your table may be reassigned. Please contact us as early as possible if you need to cancel.\n\nLoyalty points are calculated after payment. If an order is cancelled or rejected, redeemed points return to your account.",
      metaTitleFa: "قوانین و مقررات | کافه رویال", metaTitleEn: "Terms & Conditions | Royal Coffee",
      metaDescriptionFa: "قوانین سفارش، پرداخت، رزرو میز و باشگاه وفاداری کافه رویال.", metaDescriptionEn: "Royal Coffee ordering, payment, reservation and loyalty terms.",
    },
  ];
  for (const p of pages) {
    await prisma.cmsPage.upsert({ where: { slug: p.slug }, update: p, create: p });
  }

  if ((await prisma.banner.count()) === 0) {
    await prisma.banner.createMany({
      data: [
        { titleFa: "شیرینیِ لحظه‌های خاص با چیزکیک شکلاتی", titleEn: "Sweeten the moment with chocolate cheesecake", subtitleFa: "اکنون با ۱۸٪ تخفیف ویژه؛ فقط تا پایان هفته در کافه رویال.", subtitleEn: "Now 18% off for a limited time at Royal Coffee.", imageUrl: "/images/cheesecake.webp", link: "/menu?category=desserts", ctaFa: "سفارش دسر", ctaEn: "Order dessert", placement: "home_offer", isActive: true, sortOrder: 0 },
        { titleFa: "کروسان کره‌ای تازه، هر صبح", titleEn: "Fresh butter croissant every morning", subtitleFa: "شروع روزتان را با عطر قهوه تازه و کروسان گرم بسازید.", subtitleEn: "Start your day with fresh coffee and a warm croissant.", imageUrl: "/images/croissant.webp", link: "/menu?category=breakfast", ctaFa: "دیدن صبحانه‌ها", ctaEn: "See breakfast", placement: "home_offer", isActive: true, sortOrder: 1 },
      ],
    });
  }

  if ((await prisma.navigationItem.count()) === 0) {
    await prisma.navigationItem.createMany({
      data: [
        { labelFa: "خانه", labelEn: "Home", href: "/", location: "header", sortOrder: 1, isActive: true },
        { labelFa: "منو", labelEn: "Menu", href: "/menu", location: "header", sortOrder: 2, isActive: true },
        { labelFa: "رزرو میز", labelEn: "Reservations", href: "/reservations", location: "header", sortOrder: 3, isActive: true },
        { labelFa: "درباره ما", labelEn: "About", href: "/about", location: "header", sortOrder: 4, isActive: true },
        { labelFa: "تماس با ما", labelEn: "Contact", href: "/contact", location: "header", sortOrder: 5, isActive: true },
        { labelFa: "پیگیری سفارش", labelEn: "Track order", href: "/track", location: "footer", sortOrder: 1, isActive: true },
        { labelFa: "باشگاه وفاداری", labelEn: "Loyalty club", href: "/account?tab=loyalty", location: "footer", sortOrder: 2, isActive: true },
        { labelFa: "منوی دیجیتال (QR)", labelEn: "Digital menu (QR)", href: "/qr", location: "footer", sortOrder: 3, isActive: true },
        { labelFa: "حریم خصوصی", labelEn: "Privacy Policy", href: "/p/privacy", location: "footer", sortOrder: 4, isActive: true },
        { labelFa: "قوانین و مقررات", labelEn: "Terms & Conditions", href: "/p/terms", location: "footer", sortOrder: 5, isActive: true },
      ],
    });
  }

  if ((await prisma.socialLink.count()) === 0) {
    await prisma.socialLink.createMany({
      data: [
        { platform: "instagram", url: "https://instagram.com/matiiin141312", sortOrder: 1, isActive: true },
        { platform: "telegram", url: "https://t.me/Matin141312", sortOrder: 2, isActive: true },
        { platform: "whatsapp", url: "https://wa.me/989140456877", sortOrder: 3, isActive: true },
        { platform: "github", url: "https://github.com/Matin-Alinaghian", sortOrder: 4, isActive: true },
        { platform: "sms", url: "sms:+989140456877", sortOrder: 5, isActive: true },
      ],
    });
  }
  console.log("✓ CMS content, settings, navigation, banners and social links");
}

async function seedReservationsData() {
  await prisma.reservationSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, openTime: "08:00", closeTime: "23:00", slotIntervalMinutes: 30, maxGuestsPerSlot: 24, maxGuestsPerReservation: 12, tableSelectionEnabled: true, advanceBookingDays: 60, closedWeekdays: [], holidays: [], blockedDates: [] },
  });

  const tables = [
    { name: "میز ۱ (پنجره)", zone: "سالن اصلی", capacity: 2 },
    { name: "میز ۲", zone: "سالن اصلی", capacity: 2 },
    { name: "میز ۳", zone: "سالن اصلی", capacity: 4 },
    { name: "میز ۴", zone: "سالن اصلی", capacity: 4 },
    { name: "میز ۵ (خانواده)", zone: "سالن اصلی", capacity: 6 },
    { name: "میز ۶ (تراس)", zone: "تراس", capacity: 4 },
    { name: "میز ۷ (بار)", zone: "بار", capacity: 2 },
    { name: "میز ۸ (اتاق خصوصی)", zone: "اتاق خصوصی", capacity: 8 },
  ];
  for (const t of tables) {
    await prisma.cafeTable.upsert({ where: { name: t.name }, update: t, create: { ...t, isActive: true } });
  }
  console.log("✓ Reservation settings and café tables");
}

async function seedPromosAndCustomers() {
  const now = new Date();
  const far = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  const coupons = [
    { code: "WELCOME10", type: "PERCENTAGE" as const, value: 10, minOrder: 100000, maxDiscount: 50000, usageLimit: 500, perUserLimit: 1, descriptionFa: "۱۰٪ تخفیف اولین خرید", descriptionEn: "10% off your first order", expiresAt: far, isActive: true },
    { code: "ROYAL20", type: "FIXED" as const, value: 20000, minOrder: 200000, maxDiscount: null, usageLimit: 200, perUserLimit: 2, descriptionFa: "۲۰٬۰۰۰ تومان تخفیف برای سفارش‌های بالای ۲۰۰ هزار تومان", descriptionEn: "20,000 Toman off orders above 200,000 Toman", expiresAt: far, isActive: true },
  ];
  for (const c of coupons) {
    await prisma.coupon.upsert({ where: { code: c.code }, update: { ...c, usedCount: 0 }, create: { ...c, usedCount: 0 } });
  }
  const gifts = [
    { code: "ROYAL-GIFT-500", initialBalance: 500000, balance: 500000, senderName: "کافه رویال", message: "یک فنجان خوشبختی برای شما!" },
    { code: "ROYAL-GIFT-200", initialBalance: 200000, balance: 200000, senderName: "کافه رویال", message: "مهمان ما باشید." },
  ];
  for (const g of gifts) {
    await prisma.giftCard.upsert({ where: { code: g.code }, update: {}, create: { ...g, isActive: true } });
  }

  const customerHash = await bcrypt.hash("Customer@123", 12);
  const sara = await prisma.user.upsert({
    where: { email: "sara@example.com" },
    update: {},
    create: { name: "سارا محمدی", email: "sara@example.com", phone: "09121234567", passwordHash: customerHash, loyaltyPoints: 18 },
  });
  const amir = await prisma.user.upsert({
    where: { email: "amir@example.com" },
    update: {},
    create: { name: "امیر رضایی", email: "amir@example.com", phone: "09127654321", passwordHash: customerHash, loyaltyPoints: 6 },
  });
  if ((await prisma.address.count({ where: { userId: sara.id } })) === 0) {
    await prisma.address.createMany({
      data: [
        { userId: sara.id, label: "خانه", recipientName: "سارا محمدی", phone: "09121234567", province: "تهران", city: "تهران", addressLine: "خیابان ولیعصر، کوچه نیلوفر، پلاک ۱۲، واحد ۵", postalCode: "1968734511", isDefault: true },
        { userId: sara.id, label: "محل کار", recipientName: "سارا محمدی", phone: "09121234567", province: "تهران", city: "تهران", addressLine: "میدان ونک، برج نگار، طبقه ۹", postalCode: "1998714411", isDefault: false },
      ],
    });
  }
  if ((await prisma.newsletterSubscriber.count()) === 0) {
    await prisma.newsletterSubscriber.create({ data: { email: "newsletter@example.com" } });
  }
  return { sara, amir };
}

async function seedSampleOrders(customer: { saraId: string; amirId: string }) {
  if ((await prisma.order.count()) > 0) {
    console.log("• Orders already exist — skipping sample orders");
    return;
  }
  const products = await prisma.product.findMany({ include: { images: { take: 1, orderBy: { sortOrder: "asc" } } } });
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const today = dateOnly(0);

  type Sample = { no: string; days: number; status: OrderStatus; paymentStatus: PaymentStatus; paymentMethod: "ONLINE" | "CASH_ON_DELIVERY" | "PAY_AT_CAFE"; userId?: string; name: string; phone: string; items: [string, number][]; fulfillment?: "DELIVERY" | "PICKUP" };
  const samples: Sample[] = [
    { no: "RC-SEED-1001", days: 24, status: "COMPLETED", paymentStatus: "PAID", paymentMethod: "ONLINE", userId: customer.saraId, name: "سارا محمدی", phone: "09121234567", items: [["royal-latte", 2], ["chocolate-cheesecake", 1]] },
    { no: "RC-SEED-1002", days: 20, status: "COMPLETED", paymentStatus: "PAID", paymentMethod: "ONLINE", userId: customer.amirId, name: "امیر رضایی", phone: "09127654321", items: [["classic-cappuccino", 1], ["butter-croissant", 2]], fulfillment: "PICKUP" },
    { no: "RC-SEED-1003", days: 16, status: "COMPLETED", paymentStatus: "PAID", paymentMethod: "ONLINE", name: "نگار احمدی", phone: "09121112233", items: [["royal-club-sandwich", 1], ["strawberry-mojito", 2]] },
    { no: "RC-SEED-1004", days: 12, status: "COMPLETED", paymentStatus: "PAID", paymentMethod: "CASH_ON_DELIVERY", name: "محمد کاظمی", phone: "09123334455", items: [["iced-caramel-latte", 1], ["fudge-brownie", 1]] },
    { no: "RC-SEED-1005", days: 9, status: "COMPLETED", paymentStatus: "PAID", paymentMethod: "ONLINE", userId: customer.saraId, name: "سارا محمدی", phone: "09121234567", items: [["royal-latte", 1], ["strawberry-mojito", 1]] },
    { no: "RC-SEED-1006", days: 6, status: "COMPLETED", paymentStatus: "PAID", paymentMethod: "ONLINE", name: "الهام رستمی", phone: "09124445566", items: [["classic-cappuccino", 2], ["chocolate-cheesecake", 2], ["flat-white", 1]] },
    { no: "RC-SEED-1007", days: 4, status: "DELIVERED", paymentStatus: "PAID", paymentMethod: "ONLINE", userId: customer.amirId, name: "امیر رضایی", phone: "09127654321", items: [["royal-club-sandwich", 2], ["iced-americano", 2]] },
    { no: "RC-SEED-1008", days: 2, status: "DELIVERED", paymentStatus: "PAID", paymentMethod: "ONLINE", name: "رضا احمدی", phone: "09125556677", items: [["double-espresso", 1], ["butter-croissant", 1]] },
    { no: "RC-SEED-1009", days: 1, status: "COMPLETED", paymentStatus: "PAID", paymentMethod: "ONLINE", userId: customer.saraId, name: "سارا محمدی", phone: "09121234567", items: [["iced-caramel-latte", 2], ["fudge-brownie", 1]] },
    { no: "RC-SEED-1010", days: 0, status: "PREPARING", paymentStatus: "PAID", paymentMethod: "ONLINE", name: "مریم حسینی", phone: "09126667788", items: [["royal-latte", 2], ["chocolate-cheesecake", 1]] },
    { no: "RC-SEED-1011", days: 0, status: "PENDING", paymentStatus: "PAID", paymentMethod: "ONLINE", name: "کیانوش فرهادی", phone: "09127778899", items: [["royal-club-sandwich", 1], ["iced-caramel-latte", 1]] },
    { no: "RC-SEED-1012", days: 0, status: "PENDING", paymentStatus: "UNPAID", paymentMethod: "PAY_AT_CAFE", name: "نازنین اکبری", phone: "09128889900", items: [["flat-white", 1], ["butter-croissant", 1]], fulfillment: "PICKUP" },
  ];

  for (const s of samples) {
    const lines = s.items.map(([slug, qty]) => {
      const p = bySlug.get(slug);
      if (!p) throw new Error(`seed product missing: ${slug}`);
      const unitPrice = p.discountPrice ?? p.price;
      return { product: p, qty, unitPrice, lineTotal: unitPrice * qty };
    });
    const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
    const pickup = s.fulfillment === "PICKUP" || s.paymentMethod === "PAY_AT_CAFE";
    const shipping = pickup || subtotal >= 500000 ? 0 : 25000;
    const total = subtotal + shipping;
    const createdAt = daysAgo(s.days, 11 + (samples.indexOf(s) % 8));
    if (s.days === 0) createdAt.setTime(Date.now() - (samples.indexOf(s) + 1) * 7 * 60 * 1000);
    const paid = s.paymentStatus === "PAID";
    await prisma.order.create({
      data: {
        orderNumber: s.no,
        accessToken: `seed-${s.no.toLowerCase()}`,
        userId: s.userId,
        customerName: s.name,
        customerPhone: s.phone,
        fulfillment: pickup ? "PICKUP" : "DELIVERY",
        deliveryProvince: pickup ? null : "تهران",
        deliveryCity: pickup ? null : "تهران",
        deliveryAddress: pickup ? null : "خیابان ولیعصر، کوچه نیلوفر، پلاک ۱۲",
        status: s.status,
        paymentStatus: s.paymentStatus,
        paymentMethod: s.paymentMethod,
        subtotal, discount: 0, shipping, total,
        createdAt,
        paidAt: paid ? createdAt : null,
        deliveredAt: ["DELIVERED", "COMPLETED"].includes(s.status) ? createdAt : null,
        items: {
          create: lines.map((l) => ({
            productId: l.product.id, nameFa: l.product.nameFa, nameEn: l.product.nameEn, imageUrl: l.product.images[0]?.url,
            unitPrice: l.unitPrice, quantity: l.qty, lineTotal: l.lineTotal,
          })),
        },
        payment: {
          create: {
            gateway: s.paymentMethod === "ONLINE" ? "zarinpal" : s.paymentMethod === "CASH_ON_DELIVERY" ? "cash_on_delivery" : "pay_at_cafe",
            amount: total, status: s.paymentStatus,
            refId: s.paymentMethod === "ONLINE" && paid ? `SEED-${s.no.slice(-4)}` : null,
            verifiedAt: paid ? createdAt : null,
          },
        },
      },
    });
  }
  console.log("✓ Sample orders, order items and payments");
}

async function seedSampleReservations() {
  if ((await prisma.reservation.count()) > 0) {
    console.log("• Reservations already exist — skipping sample reservations");
    return;
  }
  const tables = await prisma.cafeTable.findMany({ orderBy: { name: "asc" } });
  const byName = (prefix: string) => tables.find((t) => t.name.startsWith(prefix));
  const rows: { no: string; day: number; time: string; party: number; status: "PENDING" | "APPROVED" | "COMPLETED"; name: string; phone: string; email?: string; table: string; requests?: string; userId?: string }[] = [
    { no: "RS-SEED-101", day: -6, time: "18:00", party: 2, status: "COMPLETED", name: "سارا محمدی", phone: "09121234567", email: "sara@example.com", table: "میز ۱", userId: undefined },
    { no: "RS-SEED-102", day: 0, time: "16:30", party: 2, status: "APPROVED", name: "امیر رضایی", phone: "09127654321", email: "amir@example.com", table: "میز ۲", requests: "کنار پنجره باشد، ممنون." },
    { no: "RS-SEED-103", day: 0, time: "19:00", party: 4, status: "PENDING", name: "نگار احمدی", phone: "09121112233", table: "میز ۳", requests: "جشن تولد کوچک داریم." },
    { no: "RS-SEED-104", day: 1, time: "20:00", party: 4, status: "APPROVED", name: "محمد کاظمی", phone: "09123334455", table: "میز ۴" },
    { no: "RS-SEED-105", day: 2, time: "18:30", party: 6, status: "PENDING", name: "الهام رستمی", phone: "09124445566", table: "میز ۵" },
    { no: "RS-SEED-106", day: 4, time: "17:00", party: 4, status: "APPROVED", name: "رضا احمدی", phone: "09125556677", table: "میز ۶", requests: "میز تراس." },
  ];
  for (const r of rows) {
    const table = byName(r.table);
    const date = dateOnly(r.day);
    const res = await prisma.reservation.create({
      data: {
        reservationNumber: r.no,
        customerName: r.name, customerPhone: r.phone, customerEmail: r.email,
        date, timeSlot: r.time, partySize: r.party, tableId: table?.id, specialRequests: r.requests ?? null,
        status: r.status, createdAt: r.day < 0 ? date : new Date(),
      },
    });
    if (table && r.status !== "COMPLETED" && r.day >= 0) {
      await prisma.tableBooking.create({ data: { tableId: table.id, reservationId: res.id, date, timeSlot: r.time } });
    }
  }
  console.log("✓ Sample reservations and table holds");
}

async function seedEngagement(customer: { saraId: string }) {
  await prisma.notification.upsert({
    where: { id: "seed-welcome-notification" },
    update: {},
    create: {
      id: "seed-welcome-notification", userId: customer.saraId, audience: "CUSTOMER", type: "GENERAL",
      titleFa: "به باشگاه وفاداری رویال خوش آمدید", titleEn: "Welcome to the Royal loyalty club",
      bodyFa: "شما ۱۸ امتیاز دارید. هر امتیاز معادل ۱٬۰۰۰ تومان است و می‌توانید آن را در سفارش بعدی استفاده کنید.",
      bodyEn: "You have 18 points. Each point is worth 1,000 Toman and can be used on your next order.",
      link: "/account?tab=loyalty",
    },
  });
  await prisma.notification.upsert({
    where: { id: "seed-admin-notification" },
    update: {},
    create: {
      id: "seed-admin-notification", audience: "ADMIN", type: "LOW_STOCK",
      titleFa: "هشدار موجودی: ساندویچ کلاب رویال", titleEn: "Low stock: Royal Club Sandwich",
      bodyFa: "موجودی «ساندویچ کلاب رویال» به ۱۴ عدد رسید.",
      bodyEn: "Stock for Royal Club Sandwich is down to 14.",
      link: "/admin/products",
    },
  });
  if ((await prisma.contactMessage.count()) === 0) {
    await prisma.contactMessage.create({ data: { name: "فرزاد کریمی", email: "farzad@example.com", subject: "همکاری در برگزاری رویداد", message: "سلام، برای برگزاری یک رویداد کوچک شرکتی در کافه رویال نیاز به رزرو فضای خصوصی داریم. لطفاً شرایط را ارسال کنید." } });
  }
  console.log("✓ Notifications and engagement samples");
}

async function main() {
  const existingProducts = await prisma.product.count();
  if (existingProducts > 0) {
    console.log(`Seed skipped — ${existingProducts} products already present.`);
    return;
  }
  console.log("Seeding Royal Coffee…");
  await seedRbac();
  await seedCatalog();
  await seedSettings();
  await seedReservationsData();
  const { sara, amir } = await seedPromosAndCustomers();
  await seedSampleOrders({ saraId: sara.id, amirId: amir.id });
  await seedSampleReservations();
  await seedEngagement({ saraId: sara.id });
  console.log("\nSeed complete.");
  console.log("Customer demo: sara@example.com / Customer@123");
  console.log(`Admin demo: ${(process.env.ADMIN_EMAIL || "admin@royalcoffee.ir").toLowerCase()} / ${ADMIN_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
(async () => {
  // Contact settings
  const contact = {
    phone: "09140456877 / 09130897486",
    email: "matinmatin11111385@gmail.com",
    addressFa: "اصفهان، چهارباغ، جنب هتل عباسی",
    addressEn: "Isfahan, Chaharbagh, next to Abbasi Hotel",
    hoursFa: "هر روز، ۸ صبح تا ۱۱ شب",
    hoursEn: "Every day, 8:00 AM – 11:00 PM",
    mapUrl: "https://maps.google.com/?q=Isfahan+Chaharbagh+Abbasi+Hotel",
    whatsapp: "989140456877",
  };
  await p.siteSetting.upsert({
    where: { key: "contact" },
    update: { value: contact },
    create: { key: "contact", value: contact },
  });
  console.log("contact updated");

  // Social links: replace all
  await p.socialLink.deleteMany({});
  const links = [
    { platform: "instagram", url: "https://instagram.com/matiiin141312", sortOrder: 1 },
    { platform: "telegram", url: "https://t.me/Matin141312", sortOrder: 2 },
    { platform: "whatsapp", url: "https://wa.me/989140456877", sortOrder: 3 },
    { platform: "github", url: "https://github.com/Matin-Alinaghian", sortOrder: 4 },
    { platform: "sms", url: "sms:+989140456877", sortOrder: 5 },
  ];
  for (const l of links) {
    await p.socialLink.create({ data: { ...l, isActive: true } });
  }
  console.log("social links updated");
  await p.$disconnect();
})();

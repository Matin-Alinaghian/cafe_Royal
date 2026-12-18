import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
(async () => {
  const imgs = await p.productImage.findMany({ select: { id: true, url: true } });
  let n = 0;
  for (const img of imgs) {
    if (img.url && img.url.endsWith(".jpg")) {
      await p.productImage.update({ where: { id: img.id }, data: { url: img.url.replace(/\.jpg$/, ".webp") } });
      n++;
    }
  }
  console.log("updated product images:", n);
  await p.$disconnect();
})();

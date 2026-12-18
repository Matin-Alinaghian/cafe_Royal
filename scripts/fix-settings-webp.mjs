import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
function fix(v) {
  if (typeof v === "string") return v.replace(/\.jpg\b/g, ".webp");
  if (Array.isArray(v)) return v.map(fix);
  if (v && typeof v === "object") {
    const out = {};
    for (const k of Object.keys(v)) out[k] = fix(v[k]);
    return out;
  }
  return v;
}
(async () => {
  const rows = await p.siteSetting.findMany();
  for (const r of rows) {
    const nv = fix(r.value);
    if (JSON.stringify(nv) !== JSON.stringify(r.value)) {
      await p.siteSetting.update({ where: { key: r.key }, data: { value: nv } });
      console.log("fixed", r.key);
    }
  }
  await p.$disconnect();
})();

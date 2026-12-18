import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const dir = path.resolve("public/images");
const files = fs.readdirSync(dir).filter(f => /\.(jpe?g|png)$/i.test(f));
for (const f of files) {
  const src = path.join(dir, f);
  const out = path.join(dir, f.replace(/\.(jpe?g|png)$/i, ".webp"));
  await sharp(src).webp({ quality: 78 }).toFile(out);
  console.log("converted", f, "->", path.basename(out));
}
console.log("done", files.length);

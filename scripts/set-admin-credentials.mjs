// Sets the super-admin password to admin123 (login username: admin).
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const p = new PrismaClient();
const username = "admin";
const email = `${username}@royalcoffee.ir`;
const hash = await bcrypt.hash("admin123", 12);
const role = await p.role.findUnique({ where: { code: "SUPER_ADMIN" } });
if (!role) throw new Error("SUPER_ADMIN role missing; run seed first.");
const existing = await p.adminUser.findFirst({ where: { OR: [{ email }, { email: username }] } });
if (existing) {
  await p.adminUser.update({ where: { id: existing.id }, data: { passwordHash: hash, isActive: true } });
  console.log(`admin password updated: ${existing.email}`);
} else {
  await p.adminUser.create({ data: { name: "مدیر ارشد رویال", email, passwordHash: hash, roleId: role.id, isActive: true } });
  console.log(`admin created: ${email}`);
}
await p.$disconnect();

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { adminCreateSchema, adminUpdateSchema } from "@/lib/validators";
import { fail, isErrorResponse, logActivity, ok, readJson, requireAdmin, zodMessage } from "@/lib/api";
import { hashPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const admin = await requireAdmin("admins.manage");
  if (isErrorResponse(admin)) return admin;
  const parsed = adminCreateSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const d = parsed.data;
  const role = await prisma.role.findUnique({ where: { id: d.roleId } });
  if (!role) return fail("نقش انتخابی یافت نشد.", 400);
  const exists = await prisma.adminUser.findUnique({ where: { email: d.email }, select: { id: true } });
  if (exists) return fail("این ایمیل قبلاً برای یک مدیر ثبت شده است.", 409);
  const passwordHash = await hashPassword(d.password);
  try {
    const created = await prisma.adminUser.create({
      data: { name: d.name, email: d.email, phone: d.phone, passwordHash, roleId: d.roleId, isActive: d.isActive },
      select: { id: true, name: true, email: true, isActive: true, role: { select: { nameFa: true, code: true } } },
    });
    await logActivity(admin.id, "CREATE", "admin", created.id, { email: created.email, role: created.role.code }, req);
    return ok({ admin: created }, 201);
  } catch (error) {
    console.error("[admin:admins:create]", error);
    return fail("ساخت حساب مدیر انجام نشد.", 500);
  }
}

export async function PUT(req: Request) {
  const admin = await requireAdmin("admins.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه مدیر معتبر نیست.", 400);
  const parsed = adminUpdateSchema.safeParse(body);
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const d = parsed.data;
  const existing = await prisma.adminUser.findUnique({ where: { id }, include: { role: true } });
  if (!existing) return fail("مدیر یافت نشد.", 404);
  const role = await prisma.role.findUnique({ where: { id: d.roleId } });
  if (!role) return fail("نقش انتخابی یافت نشد.", 400);
  if (existing.id === admin.id && (!d.isActive || role.code !== "SUPER_ADMIN")) {
    return fail("نمی‌توانید حساب مدیر ارشد خودتان را غیرفعال کنید یا نقش آن را تغییر دهید.", 400);
  }
  if (existing.role.code === "SUPER_ADMIN" && role.code !== "SUPER_ADMIN") {
    const otherSupers = await prisma.adminUser.count({ where: { role: { code: "SUPER_ADMIN" }, isActive: true, id: { not: id } } });
    if (otherSupers === 0) return fail("حداقل یک مدیر ارشد فعال باید باقی بماند.", 400);
  }
  const owner = await prisma.adminUser.findUnique({ where: { email: d.email }, select: { id: true } });
  if (owner && owner.id !== id) return fail("این ایمیل قبلاً برای مدیر دیگری ثبت شده است.", 409);

  const data: Prisma.AdminUserUpdateInput = { name: d.name, email: d.email, phone: d.phone || null, isActive: d.isActive, role: { connect: { id: role.id } } };
  if (d.password) data.passwordHash = await hashPassword(d.password);
  try {
    const updated = await prisma.adminUser.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true, isActive: true, role: { select: { nameFa: true, code: true } } },
    });
    await logActivity(admin.id, "UPDATE", "admin", id, { email: updated.email, role: updated.role.code, isActive: updated.isActive }, req);
    return ok({ admin: updated });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail("این ایمیل قبلاً برای مدیر دیگری ثبت شده است.", 409);
    console.error("[admin:admins:update]", error);
    return fail("به‌روزرسانی حساب مدیر انجام نشد.", 500);
  }
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin("admins.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const roleId = typeof body?.roleId === "string" ? body.roleId : "";
  const permissions = Array.isArray(body?.permissions) ? body.permissions.filter((p): p is string => typeof p === "string") : null;
  if (!roleId || !permissions) return fail("نقش و فهرست دسترسی‌ها را ارسال کنید.", 400);
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) return fail("نقش یافت نشد.", 404);
  if (role.code === "SUPER_ADMIN") return fail("مدیر ارشد همیشه دسترسی کامل دارد و دسترسی‌های آن قابل تغییر نیست.", 400);
  const known = await prisma.permission.findMany({ where: { code: { in: permissions } }, select: { id: true, code: true } });
  if (known.length !== new Set(permissions).size) return fail("یکی از دسترسی‌های انتخابی معتبر نیست.", 400);
  await prisma.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({ where: { roleId } });
    if (known.length) await tx.rolePermission.createMany({ data: known.map((p) => ({ roleId, permissionId: p.id })) });
  });
  await logActivity(admin.id, "UPDATE", "role-permissions", roleId, { role: role.code, permissions: known.map((p) => p.code) }, req);
  return ok({ ok: true });
}

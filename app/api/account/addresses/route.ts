import { prisma } from "@/lib/prisma";
import { addressSchema } from "@/lib/validators";
import { fail, isErrorResponse, ok, readJson, requireCustomer, zodMessage } from "@/lib/api";

export async function POST(req: Request) {
  const session = await requireCustomer();
  if (isErrorResponse(session)) return session;
  const body = await readJson(req);
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const data = parsed.data;
  const count = await prisma.address.count({ where: { userId: session.id } });
  const makeDefault = data.isDefault || count === 0;
  const address = await prisma.$transaction(async (tx) => {
    if (makeDefault) await tx.address.updateMany({ where: { userId: session.id }, data: { isDefault: false } });
    return tx.address.create({
      data: {
        userId: session.id, label: data.label, recipientName: data.recipientName, phone: data.phone, province: data.province,
        city: data.city, addressLine: data.addressLine, postalCode: data.postalCode ?? null, isDefault: makeDefault,
      },
    });
  });
  return ok({ address }, 201);
}

export async function PUT(req: Request) {
  const session = await requireCustomer();
  if (isErrorResponse(session)) return session;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه آدرس معتبر نیست.", 400);
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const existing = await prisma.address.findFirst({ where: { id, userId: session.id } });
  if (!existing) return fail("آدرس یافت نشد.", 404);
  const data = parsed.data;
  const makeDefault = data.isDefault || existing.isDefault;
  const address = await prisma.$transaction(async (tx) => {
    if (makeDefault) await tx.address.updateMany({ where: { userId: session.id, id: { not: id } }, data: { isDefault: false } });
    return tx.address.update({
      where: { id },
      data: {
        label: data.label, recipientName: data.recipientName, phone: data.phone, province: data.province, city: data.city,
        addressLine: data.addressLine, postalCode: data.postalCode ?? null, isDefault: makeDefault,
      },
    });
  });
  return ok({ address });
}

export async function DELETE(req: Request) {
  const session = await requireCustomer();
  if (isErrorResponse(session)) return session;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : new URL(req.url).searchParams.get("id") || "";
  if (!id) return fail("شناسه آدرس معتبر نیست.", 400);
  const existing = await prisma.address.findFirst({ where: { id, userId: session.id } });
  if (!existing) return fail("آدرس یافت نشد.", 404);
  await prisma.$transaction(async (tx) => {
    await tx.address.delete({ where: { id } });
    if (existing.isDefault) {
      const next = await tx.address.findFirst({ where: { userId: session.id }, orderBy: { createdAt: "desc" } });
      if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  });
  return ok({ ok: true });
}

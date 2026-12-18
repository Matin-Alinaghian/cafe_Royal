import { prisma } from "@/lib/prisma";
import { fail, isErrorResponse, ok, readJson, requireCustomer } from "@/lib/api";

export async function PATCH(req: Request) {
  const session = await requireCustomer();
  if (isErrorResponse(session)) return session;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : null;
  if (id) {
    const existing = await prisma.notification.findFirst({ where: { id, userId: session.id } });
    if (!existing) return fail("اعلان یافت نشد.", 404);
    await prisma.notification.update({ where: { id }, data: { isRead: true } });
  } else {
    await prisma.notification.updateMany({ where: { userId: session.id, isRead: false }, data: { isRead: true } });
  }
  return ok({ ok: true });
}

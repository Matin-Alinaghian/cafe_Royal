import { prisma } from "@/lib/prisma";
import { isErrorResponse, ok, requireAdmin } from "@/lib/api";

export async function PATCH() {
  const admin = await requireAdmin("dashboard.view");
  if (isErrorResponse(admin)) return admin;
  await prisma.notification.updateMany({ where: { audience: "ADMIN", isRead: false }, data: { isRead: true } });
  return ok({ ok: true });
}

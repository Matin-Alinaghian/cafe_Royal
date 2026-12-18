import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, isErrorResponse, logActivity, ok, readJson, requireAdmin, zodMessage } from "@/lib/api";

const reviewActionSchema = z.object({ id: z.string().min(1), status: z.enum(["PENDING", "APPROVED", "REJECTED"]) });

export async function PATCH(req: Request) {
  const admin = await requireAdmin("reviews.manage");
  if (isErrorResponse(admin)) return admin;
  const parsed = reviewActionSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const existing = await prisma.review.findUnique({ where: { id: parsed.data.id } });
  if (!existing) return fail("نظر یافت نشد.", 404);
  const review = await prisma.review.update({ where: { id: existing.id }, data: { status: parsed.data.status } });
  await logActivity(admin.id, "STATUS", "review", review.id, { status: review.status }, req);
  return ok({ review: { id: review.id, status: review.status } });
}

export async function DELETE(req: Request) {
  const admin = await requireAdmin("reviews.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه نظر معتبر نیست.", 400);
  const existing = await prisma.review.findUnique({ where: { id } });
  if (!existing) return fail("نظر یافت نشد.", 404);
  await prisma.review.delete({ where: { id } });
  await logActivity(admin.id, "DELETE", "review", id, { author: existing.authorName }, req);
  return ok({ ok: true });
}

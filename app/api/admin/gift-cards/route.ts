import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { giftCardSchema } from "@/lib/validators";
import { fail, isErrorResponse, logActivity, ok, readJson, requireAdmin, zodMessage } from "@/lib/api";

function randomCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const block = () => Array.from({ length: 4 }, () => alphabet[crypto.randomInt(alphabet.length)]).join("");
  return `ROYAL-${block()}-${block()}`;
}

export async function POST(req: Request) {
  const admin = await requireAdmin("coupons.manage");
  if (isErrorResponse(admin)) return admin;
  const parsed = giftCardSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error), 400);
  const d = parsed.data;
  const code = d.code || randomCode();
  try {
    const card = await prisma.giftCard.create({
      data: { code, initialBalance: d.initialBalance, balance: d.initialBalance, isActive: d.isActive, expiresAt: d.expiresAt, recipientEmail: d.recipientEmail, senderName: d.senderName || null, message: d.message || null },
    });
    await logActivity(admin.id, "CREATE", "gift-card", card.id, { code: card.code, initialBalance: card.initialBalance }, req);
    return ok({ giftCard: card }, 201);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail("این کد کارت هدیه قبلاً ثبت شده است.", 409);
    console.error("[admin:gift-card:create]", error);
    return fail("صدور کارت هدیه انجام نشد.", 500);
  }
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin("coupons.manage");
  if (isErrorResponse(admin)) return admin;
  const body = await readJson(req);
  const id = typeof body?.id === "string" ? body.id : "";
  if (!id) return fail("شناسه کارت هدیه معتبر نیست.", 400);
  const existing = await prisma.giftCard.findUnique({ where: { id } });
  if (!existing) return fail("کارت هدیه یافت نشد.", 404);
  const data: Prisma.GiftCardUpdateInput = {};
  if (typeof body?.isActive === "boolean") data.isActive = body.isActive;
  if (body?.balance !== undefined) {
    const balance = Number(body.balance);
    if (!Number.isInteger(balance) || balance < 0 || balance > 1_000_000_000) return fail("موجودی کارت هدیه معتبر نیست.", 400);
    data.balance = balance;
  }
  const giftCard = await prisma.giftCard.update({ where: { id }, data });
  await logActivity(admin.id, "UPDATE", "gift-card", id, { isActive: giftCard.isActive, balance: giftCard.balance }, req);
  return ok({ giftCard });
}

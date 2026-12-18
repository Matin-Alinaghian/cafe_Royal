import { prisma } from "@/lib/prisma";
import { fail, ok, readJson, requireCustomer, isErrorResponse } from "@/lib/api";

export async function POST(req: Request) {
  const session = await requireCustomer();
  if (isErrorResponse(session)) return session;
  const body = await readJson(req);
  const productId = typeof body?.productId === "string" ? body.productId : "";
  if (!productId) return fail("شناسه محصول معتبر نیست.", 400);
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
  if (!product) return fail("محصول یافت نشد.", 404);

  const existing = await prisma.favorite.findUnique({
    where: { userId_productId: { userId: session.id, productId } },
    select: { id: true },
  });
  if (existing) {
    await prisma.favorite.delete({ where: { id: existing.id } });
    return ok({ favorited: false });
  }
  await prisma.favorite.create({ data: { userId: session.id, productId } });
  return ok({ favorited: true });
}

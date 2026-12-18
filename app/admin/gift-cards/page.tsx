import { redirect } from "next/navigation";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminPageHeader } from "@/components/admin/ui";
import { GiftCardsClient, type GiftCardRow } from "@/components/admin/gift-cards-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "کارت‌های هدیه" };

export default async function AdminGiftCardsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "coupons.manage")) return <AdminAccessDenied />;
  const cards = await prisma.giftCard.findMany({ orderBy: { createdAt: "desc" } });
  const rows: GiftCardRow[] = cards.map((c) => ({ id: c.id, code: c.code, initialBalance: c.initialBalance, balance: c.balance, isActive: c.isActive, expiresAt: c.expiresAt?.toISOString() ?? null, recipientEmail: c.recipientEmail, senderName: c.senderName, message: c.message, createdAt: c.createdAt.toISOString() }));
  return (
    <div>
      <AdminPageHeader title="کارت‌های هدیه" subtitle="صدور، فعال/غیرفعال‌سازی و مدیریت موجودی کارت‌های هدیه کافه رویال. موجودی کارت‌ها در کیف پول الکترونیکی سفارش قابل استفاده است." />
      <GiftCardsClient cards={rows} />
    </div>
  );
}

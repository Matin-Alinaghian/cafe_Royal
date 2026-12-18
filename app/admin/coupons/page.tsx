import { redirect } from "next/navigation";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminPageHeader } from "@/components/admin/ui";
import { CouponsClient, type CouponRow } from "@/components/admin/coupons-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "کدهای تخفیف" };

export default async function AdminCouponsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "coupons.manage")) return <AdminAccessDenied />;
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
  const rows: CouponRow[] = coupons.map((c) => ({ id: c.id, code: c.code, descriptionFa: c.descriptionFa ?? "", descriptionEn: c.descriptionEn ?? "", type: c.type, value: c.value, minOrder: c.minOrder, maxDiscount: c.maxDiscount, usageLimit: c.usageLimit, perUserLimit: c.perUserLimit, usedCount: c.usedCount, startsAt: c.startsAt?.toISOString() ?? null, expiresAt: c.expiresAt?.toISOString() ?? null, isActive: c.isActive }));
  return (
    <div>
      <AdminPageHeader title="کدهای تخفیف" subtitle="کدهای درصدی یا مبلغ ثابت با سقف استفاده، حداقل سفارش و تاریخ اعتبار بسازید." />
      <CouponsClient coupons={rows} />
    </div>
  );
}

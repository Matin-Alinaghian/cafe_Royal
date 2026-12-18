import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminPageHeader } from "@/components/admin/ui";
import { ReviewsClient, type ReviewRow } from "@/components/admin/reviews-client";
import { REVIEW_STATUS_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata = { title: "نظرات مشتریان" };
type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminReviewsPage({ searchParams }: { searchParams: SP }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "reviews.manage")) return <AdminAccessDenied />;
  const sp = await searchParams;
  const status = (Array.isArray(sp.status) ? sp.status[0] : sp.status) || "";
  const where = status ? { status: status as never } : {};
  const [total, reviews, counts] = await Promise.all([
    prisma.review.count(),
    prisma.review.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { product: { select: { nameFa: true, slug: true } } } }),
    prisma.review.groupBy({ by: ["status"], _count: true }),
  ]);
  const countOf = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  const rows: ReviewRow[] = reviews.map((r) => ({ id: r.id, productId: r.productId, productName: r.product.nameFa, productSlug: r.product.slug, authorName: r.authorName, rating: r.rating, comment: r.comment, status: r.status, createdAt: r.createdAt.toISOString() }));

  return (
    <div>
      <AdminPageHeader title="مدیریت نظرات" subtitle={`${total.toLocaleString("fa-IR")} نظر ثبت شده — فقط نظرات تاییدشده در فروشگاه نمایش داده می‌شوند.`} />
      <div className="flex flex-wrap gap-2 mb-5 text-[11.5px]">
        <Link href="/admin/reviews" className={`rounded-full border px-3.5 py-1.5 transition ${!status ? "border-amber/40 bg-amber/10 text-amber" : "border-line text-muted hover:text-cream"}`}>همه ({total.toLocaleString("fa-IR")})</Link>
        {Object.entries(REVIEW_STATUS_LABELS).map(([k, v]) => <Link key={k} href={`/admin/reviews?status=${k}`} className={`rounded-full border px-3.5 py-1.5 transition ${status === k ? "border-amber/40 bg-amber/10 text-amber" : "border-line text-muted hover:text-cream"}`}>{v.fa} ({countOf(k).toLocaleString("fa-IR")})</Link>)}
      </div>
      <ReviewsClient reviews={rows} />
    </div>
  );
}

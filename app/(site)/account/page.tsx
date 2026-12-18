import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountClient } from "@/components/account/account-client";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toProductCard, productCardInclude } from "@/lib/product-view";
import { localizedMetadata } from "@/lib/page-meta";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { return localizedMetadata("حساب کاربری", "My account", { robots: { index: false, follow: false } }); }

const TABS = ["overview", "orders", "reservations", "addresses", "favorites", "loyalty", "profile", "notifications"] as const;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AccountPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getCustomerSession();
  if (!session) redirect("/login?next=/account");
  const sp = await searchParams;
  const raw = Array.isArray(sp.tab) ? sp.tab[0] : sp.tab;
  const initialTab = (TABS as readonly string[]).includes(raw || "") ? (raw as (typeof TABS)[number]) : "overview";

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    include: {
      addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] },
      orders: { orderBy: { createdAt: "desc" }, include: { items: { select: { id: true, nameFa: true, nameEn: true, quantity: true } } } },
      reservations: { orderBy: { date: "desc" }, include: { table: { select: { name: true } } } },
      favorites: { orderBy: { createdAt: "desc" }, include: { product: { include: productCardInclude } } },
      loyaltyTransactions: { orderBy: { createdAt: "desc" }, take: 60 },
      notifications: { orderBy: { createdAt: "desc" }, take: 40 },
    },
  });
  if (!user) redirect("/login?next=/account");

  return (
    <div className="pt-[104px] pb-16">
      <div className="container-x">
        <AccountClient
          initialTab={initialTab}
          user={{ name: user.name, email: user.email, phone: user.phone, loyaltyPoints: user.loyaltyPoints, createdAt: user.createdAt.toISOString() }}
          orders={user.orders.map((o) => ({ id: o.id, orderNumber: o.orderNumber, accessToken: o.accessToken, status: o.status, paymentStatus: o.paymentStatus, paymentMethod: o.paymentMethod, fulfillment: o.fulfillment, total: o.total, createdAt: o.createdAt.toISOString(), items: o.items }))}
          reservations={user.reservations.map((r) => ({ id: r.id, reservationNumber: r.reservationNumber, date: r.date.toISOString().slice(0, 10), timeSlot: r.timeSlot, partySize: r.partySize, status: r.status, specialRequests: r.specialRequests, table: r.table ? { name: r.table.name } : null }))}
          addresses={user.addresses.map((a) => ({ id: a.id, label: a.label, recipientName: a.recipientName, phone: a.phone, province: a.province, city: a.city, addressLine: a.addressLine, postalCode: a.postalCode, isDefault: a.isDefault }))}
          favorites={user.favorites.filter((f) => f.product.isPublished).map((f) => toProductCard(f.product))}
          transactions={user.loyaltyTransactions.map((t) => ({ id: t.id, points: t.points, type: t.type, reason: t.reason, createdAt: t.createdAt.toISOString() }))}
          notifications={user.notifications.map((n) => ({ id: n.id, titleFa: n.titleFa, titleEn: n.titleEn, bodyFa: n.bodyFa, bodyEn: n.bodyEn, link: n.link, isRead: n.isRead, createdAt: n.createdAt.toISOString() }))}
        />
      </div>
    </div>
  );
}

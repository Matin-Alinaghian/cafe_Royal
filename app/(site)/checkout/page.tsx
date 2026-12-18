import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutClient } from "@/components/checkout/checkout-client";
import { getCustomerSession } from "@/lib/auth";
import { getLocale, getDictionary } from "@/lib/i18n";
import { prisma } from "@/lib/prisma";
import { zarinpalConfigured } from "@/lib/payments/zarinpal";
import { localizedMetadata } from "@/lib/page-meta";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { return localizedMetadata("تکمیل سفارش", "Checkout"); }

export default async function CheckoutPage() {
  const [locale, session] = await Promise.all([getLocale(), getCustomerSession()]);
  const t = getDictionary(locale);
  let user: { name: string; email: string; phone: string | null; loyaltyPoints: number } | null = null;
  let addresses: { id: string; label: string; recipientName: string; phone: string; province: string; city: string; addressLine: string; postalCode: string | null; isDefault: boolean }[] = [];
  if (session) {
    const row = await prisma.user.findUnique({ where: { id: session.id }, select: { name: true, email: true, phone: true, loyaltyPoints: true, addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] } } });
    if (!row) redirect("/login?next=/checkout");
    user = { name: row.name, email: row.email, phone: row.phone, loyaltyPoints: row.loyaltyPoints };
    addresses = row.addresses.map((a) => ({ id: a.id, label: a.label, recipientName: a.recipientName, phone: a.phone, province: a.province, city: a.city, addressLine: a.addressLine, postalCode: a.postalCode, isDefault: a.isDefault }));
  }
  const onlineEnabled = zarinpalConfigured();

  return (
    <div className="pt-[104px] pb-16">
      <div className="container-x">
        <div className="mb-7 max-w-2xl">
          <span className="eyebrow mb-2"><span className="w-6 h-px bg-amber/60" />{locale === "fa" ? "سفارش آنلاین" : "Online order"}</span>
          <h1 className="display text-3xl md:text-[42px]">{t.checkout.title}</h1>
          <p className="text-muted text-sm leading-7 mt-2">{t.checkout.subtitle}</p>
        </div>
        <CheckoutClient user={user} addresses={addresses} onlineEnabled={onlineEnabled} />
      </div>
    </div>
  );
}

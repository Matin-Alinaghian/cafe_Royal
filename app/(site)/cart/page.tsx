import type { Metadata } from "next";
import { CartClient } from "@/components/cart/cart-client";
import { getDictionary, getLocale } from "@/lib/i18n";
import { localizedMetadata } from "@/lib/page-meta";
import { zarinpalConfigured } from "@/lib/payments/zarinpal";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { return localizedMetadata("سبد خرید", "Cart"); }
export default async function CartPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const onlineEnabled = zarinpalConfigured();
  return (
    <div className="pt-[108px] pb-16">
      <div className="container-x">
        <div className="mb-7"><span className="eyebrow mb-2"><span className="w-6 h-px bg-amber/60" />{locale === "fa" ? "سفارش شما" : "Your order"}</span><h1 className="display text-3xl md:text-[42px]">{t.cart.title}</h1></div>
        <CartClient onlineEnabled={onlineEnabled} />
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { PackageSearch } from "lucide-react";
import { TrackForm } from "@/components/order/track-form";
import { getDictionary, getLocale } from "@/lib/i18n";
import { localizedMetadata } from "@/lib/page-meta";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { return localizedMetadata("پیگیری سفارش", "Track order"); }

export default async function TrackPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return (
    <div className="pt-[120px] pb-20">
      <div className="container-x max-w-2xl">
        <div className="text-center mb-8">
          <span className="w-16 h-16 mx-auto rounded-2xl bg-amber/12 border border-amber/25 text-amber grid place-items-center mb-4"><PackageSearch className="w-8 h-8" /></span>
          <h1 className="display text-3xl md:text-4xl">{t.track.title}</h1>
          <p className="text-muted text-sm leading-8 mt-3">{t.track.subtitle}</p>
        </div>
        <TrackForm />
      </div>
    </div>
  );
}

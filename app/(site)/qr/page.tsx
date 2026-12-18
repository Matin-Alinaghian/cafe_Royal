import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { Download, QrCode, Smartphone } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getDictionary, getLocale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const fa = locale === "fa";
  return pageMetadata({
    locale,
    title: fa ? "منوی دیجیتال QR" : "Digital QR menu",
    description: fa
      ? "کد QR منوی کافه رویال را دانلود کنید و روی میزها، بسته‌بندی سفارش‌ها یا استوری اینستاگرام بگذارید تا مهمان‌ها منو را روی گوشی ببینند."
      : "Download the Royal Coffee menu QR code for tables, packaging or Instagram stories so guests can open the menu on their phone.",
    path: "/qr",
  });
}

export default async function QrPage() {
  const locale = await getLocale();
  const [t, categories] = await Promise.all([getDictionary(locale), prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } })]);
  const fa = locale === "fa";
  const base = (process.env.APP_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
  const url = `${base}/menu?utm_source=qr`;
  const qr = await QRCode.toDataURL(url, { width: 720, margin: 1, color: { dark: "#160D08", light: "#F1E5D6" }, errorCorrectionLevel: "M" });
  return (
    <div className="pt-[116px] pb-20">
      <div className="container-x max-w-4xl">
        <div className="text-center mb-8">
          <span className="eyebrow mb-3 justify-center"><span className="w-6 h-px bg-amber/60" />{fa ? "منوی دیجیتال" : "Digital menu"}</span>
          <h1 className="display text-3xl md:text-[42px]">{fa ? "منوی رویال را با گوشی خود ببینید" : "View the Royal menu on your phone"}</h1>
          <p className="text-muted text-sm leading-8 mt-3 max-w-xl mx-auto">{fa ? "این کد QR را با دوربین گوشی اسکن کنید تا منوی کامل کافه، قیمت‌ها و امکان سفارش آنلاین را ببینید." : "Scan this QR code with your phone camera to open the full menu, prices and online ordering."}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-[360px_minmax(0,1fr)] gap-6 items-center rounded-[32px] border border-line bg-gradient-to-br from-tone1 via-tone2 to-tone3 p-6 md:p-9">
          <div className="mx-auto rounded-[26px] bg-[#F1E5D6] p-4 shadow-2xl border-[6px] border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={fa ? "کد QR منوی کافه رویال" : "Royal Coffee menu QR code"} width={300} height={300} className="rounded-xl block w-[260px] h-[260px] sm:w-[300px] sm:h-[300px]" />
            <p className="text-center text-espresso font-black text-sm tracking-[0.2em] mt-3">ROYAL COFFEE</p>
          </div>
          <div>
            <h2 className="text-2xl font-extrabold flex items-center gap-2"><QrCode className="w-6 h-6 text-amber" />{fa ? "رویال کافی، همیشه همراه شما" : "Royal Coffee, always with you"}</h2>
            <p className="text-sm text-muted leading-8 mt-3">{fa ? "این کد را می‌توانید روی میزهای کافه، بسته‌بندی سفارش‌ها یا استوری اینستاگرام استفاده کنید." : "Use this code on café tables, order packaging or Instagram stories."}</p>
            <div className="mt-5 rounded-2xl border border-line bg-black/20 p-3 text-[11.5px] text-muted break-all" dir="ltr">{url}</div>
            <div className="flex flex-wrap gap-3 mt-5">
              <a href={qr} download="royal-coffee-menu-qr.png" className="btn-primary"><Download className="w-4 h-4" />{fa ? "دانلود تصویر QR" : "Download QR image"}</a>
              <Link href="/menu" className="btn-outline"><Smartphone className="w-4 h-4" />{fa ? "باز کردن منو" : "Open menu"}</Link>
            </div>
            <div className="hairline my-5" />
            <p className="text-xs text-muted mb-3">{fa ? "دسترسی سریع به دسته‌بندی‌ها" : "Quick category links"}</p>
            <div className="flex flex-wrap gap-2">{categories.map((c) => <Link key={c.id} href={`/menu?category=${c.slug}`} className="rounded-full border border-line px-3.5 py-1.5 text-xs text-cream/80 hover:text-amber hover:border-amber/40 transition">{fa ? c.nameFa : c.nameEn}</Link>)}</div>
          </div>
        </div>
        <p className="text-center text-[11px] text-muted mt-5">{t.common.copy} — {fa ? "برای چاپ روی میزها از این تصویر استفاده کنید." : "Print this image for your tables."}</p>
      </div>
    </div>
  );
}

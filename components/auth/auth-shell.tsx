import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/logo";

export function AuthShell({ locale, title, subtitle, children }: { locale: "fa" | "en"; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="pt-[104px] pb-16">
      <div className="container-x">
        <div className="max-w-5xl mx-auto rounded-[32px] overflow-hidden border border-line bg-tone2 grid lg:grid-cols-2">
          <div className="relative hidden lg:block min-h-[620px]">
            <Image src="/images/interior.webp" alt="Royal Coffee" fill sizes="50vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/45 to-espresso/15" />
            <div className="absolute inset-x-0 bottom-0 p-8">
              <Logo locale={locale} />
              <p className="mt-6 text-xl font-extrabold leading-9">{locale === "fa" ? "قهوه‌ای فراتر از انتظار..." : "Coffee beyond expectation..."}</p>
              <p className="mt-2 text-[13px] text-cream/65 leading-7">{locale === "fa" ? "عضو باشگاه رویال شوید، امتیاز جمع کنید و لحظه‌های خوب بسازید." : "Join the Royal club, collect points and make good moments."}</p>
            </div>
          </div>
          <div className="p-7 sm:p-10">
            <div className="lg:hidden mb-7"><Logo locale={locale} /></div>
            <h1 className="display text-3xl">{title}</h1>
            <p className="text-muted text-sm leading-7 mt-2 mb-7">{subtitle}</p>
            {children}
            <p className="mt-8 text-center"><Link href="/" className="text-xs text-muted hover:text-amber transition">← {locale === "fa" ? "بازگشت به صفحه اصلی" : "Back to home"}</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="min-h-screen grid place-items-center px-6 py-20 bg-[radial-gradient(ellipse_at_top,rgba(var(--glow-2),.35),transparent_60%)]">
      <div className="text-center max-w-lg">
        <div className="flex justify-center mb-8"><Logo /></div>
        <p className="display text-[96px] leading-none gold-text">۴۰۴</p>
        <h1 className="text-2xl font-extrabold mt-4">صفحه مورد نظر پیدا نشد</h1>
        <p className="text-sm text-muted leading-8 mt-3">ممکن است آدرس تغییر کرده باشد یا صفحه حذف شده باشد. می‌توانید از منو یا صفحه اصلی شروع کنید.</p>
        <div className="flex flex-wrap justify-center gap-3 mt-7">
          <Link href="/" className="btn-primary">بازگشت به خانه</Link>
          <Link href="/menu" className="btn-outline">مشاهده منو</Link>
        </div>
      </div>
    </div>
  );
}

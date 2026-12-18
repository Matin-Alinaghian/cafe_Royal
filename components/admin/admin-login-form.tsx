"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Loader2, LogIn, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/admin/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ورود انجام نشد.");
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ورود انجام نشد.");
      setBusy(false);
    }
  }

  return (
    <div dir="rtl" className="min-h-screen grid lg:grid-cols-2 bg-[#100905] text-cream">
      <div className="hidden lg:flex flex-col justify-between p-12 relative overflow-hidden border-l border-line bg-[radial-gradient(600px_400px_at_20%_20%,rgba(196,123,54,.22),transparent_65%),radial-gradient(500px_400px_at_80%_80%,rgba(89,53,31,.5),transparent_70%)]">
        <Logo />
        <div>
          <span className="eyebrow mb-4"><span className="w-6 h-px bg-amber/60" />پنل مدیریت کافه رویال</span>
          <h1 className="display text-4xl leading-[1.5]">مدیریت یک تجربه<br /><span className="gold-text">فراتر از یک فنجان قهوه</span></h1>
          <p className="text-sm text-muted leading-8 mt-5 max-w-md">سفارش‌ها، رزرو میزها، منوی کافه و محتوای سایت را از یک پنل یکپارچه مدیریت کنید. دسترسی هر مدیر بر اساس نقش او تعیین می‌شود.</p>
          <div className="grid grid-cols-3 gap-3 mt-8 max-w-md">
            {[{ t: "سفارش‌ها", d: "پردازش لحظه‌ای" }, { t: "رزروها", d: "مدیریت میزها" }, { t: "محتوا", d: "ویرایش زنده سایت" }].map((x) => <div key={x.t} className="rounded-2xl border border-line bg-black/20 p-4"><p className="text-[13px] font-extrabold text-amber">{x.t}</p><p className="text-[11px] text-muted mt-1">{x.d}</p></div>)}
          </div>
        </div>
        <p className="text-[11px] text-muted">© ۲۰۲۶ کافه رویال — تمامی حقوق محفوظ است.</p>
      </div>

      <div className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8"><Logo /></div>
          <span className="w-12 h-12 rounded-2xl bg-amber/12 border border-amber/25 text-amber grid place-items-center mb-5"><ShieldCheck className="w-6 h-6" /></span>
          <h2 className="text-2xl font-black">ورود به پنل مدیریت</h2>
          <p className="text-sm text-muted leading-7 mt-2">ایمیل و رمز عبور حساب مدیریت خود را وارد کنید.</p>
          {error && <div role="alert" className="mt-5 rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-xs leading-6 text-red-200">{error}</div>}
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div><label htmlFor="adm-email" className="label">ایمیل مدیریت</label><input id="adm-email" type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className="input text-start" placeholder="admin@royalcoffee.ir" autoComplete="username" /></div>
            <div>
              <label htmlFor="adm-pass" className="label">رمز عبور</label>
              <div className="relative">
                <input id="adm-pass" type={show ? "text" : "password"} required dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} className="input text-start pe-11" placeholder="••••••••" autoComplete="current-password" />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "پنهان کردن رمز" : "نمایش رمز"} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted hover:text-amber">{show ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}</button>
              </div>
            </div>
            <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}{busy ? "در حال ورود..." : "ورود به پنل"}</button>
          </form>
          <div className="mt-6 rounded-2xl border border-line bg-white/[0.025] p-4 text-[11.5px] leading-6 text-muted">
            <p className="font-bold text-cream/80 mb-1">حساب‌های نمونه (فقط داده اولیه)</p>
            <p>مدیر ارشد: <span dir="ltr" className="text-amber">admin@royalcoffee.ir</span> / <span dir="ltr" className="text-amber">Royal@12345</span></p>
            <p>سایر نقش‌ها: store@ ، orders@ ، reservations@ ، content@royalcoffee.ir با همان رمز</p>
          </div>
          <p className="text-center text-xs text-muted mt-6"><Link href="/" className="hover:text-amber transition">← بازگشت به سایت کافه رویال</Link></p>
        </div>
      </div>
    </div>
  );
}

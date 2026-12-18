"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useI18n, useToast } from "@/components/providers";

function PasswordInput({ id, value, onChange, placeholder, autoComplete }: { id: string; value: string; onChange: (v: string) => void; placeholder?: string; autoComplete?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? "text" : "password"} required value={value} onChange={(e) => onChange(e.target.value)} className="input input-icon-end" placeholder={placeholder} autoComplete={autoComplete} />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute top-1/2 -translate-y-1/2 end-3 text-muted hover:text-amber transition">
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return <div role="alert" className="mb-4 rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-xs leading-6 text-red-200">{message}</div>;
}

export function LoginForm({ next }: { next: string }) {
  const { t, locale } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      toast(t.auth.loginSuccess);
      router.push(next || "/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <ErrorBox message={error} />
      <div className="space-y-4">
        <div><label htmlFor="login-email" className="label">{t.auth.email}</label><input id="login-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input text-start" dir="ltr" autoComplete="email" placeholder="you@example.com" /></div>
        <div>
          <div className="flex items-center justify-between"><label htmlFor="login-password" className="label">{t.auth.password}</label><Link href="/forgot-password" className="text-xs text-amber hover:underline mb-1.5">{t.auth.forgot}</Link></div>
          <PasswordInput id="login-password" value={password} onChange={setPassword} autoComplete="current-password" />
        </div>
      </div>
      <button type="submit" disabled={busy} className="btn-primary w-full mt-6 py-3.5">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}{t.auth.login}</button>
      <p className="text-center text-[13px] text-muted mt-6">{t.auth.noAccount} <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-amber font-bold hover:underline">{t.auth.createAccount}</Link></p>
      {process.env.NODE_ENV !== "production" && (
        <p className="mt-5 rounded-xl border border-line bg-black/20 px-3 py-2.5 text-[11px] text-muted text-center leading-6" dir="ltr">Demo: sara@example.com / Customer@123</p>
      )}
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const { t, locale } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (form.password !== form.confirm) { setError(t.auth.passwordMismatch); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.name, email: form.email, phone: form.phone || undefined, password: form.password }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      toast(t.auth.registerSuccess);
      router.push(next || "/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <ErrorBox message={error} />
      <div className="space-y-4">
        <div><label htmlFor="reg-name" className="label">{t.auth.name}</label><input id="reg-name" required value={form.name} onChange={set("name")} className="input" placeholder={t.auth.namePlaceholder} autoComplete="name" /></div>
        <div><label htmlFor="reg-email" className="label">{t.auth.email}</label><input id="reg-email" type="email" required value={form.email} onChange={set("email")} className="input text-start" dir="ltr" autoComplete="email" /></div>
        <div><label htmlFor="reg-phone" className="label">{t.auth.phone} <span className="text-muted font-normal">({t.common.optional})</span></label><input id="reg-phone" value={form.phone} onChange={set("phone")} className="input text-start" dir="ltr" inputMode="tel" placeholder="09121234567" autoComplete="tel" /></div>
        <div><label htmlFor="reg-password" className="label">{t.auth.password}</label><PasswordInput id="reg-password" value={form.password} onChange={(v) => setForm((f) => ({ ...f, password: v }))} autoComplete="new-password" /><p className="text-[11px] text-muted mt-1.5">{t.auth.passwordHint}</p></div>
        <div><label htmlFor="reg-confirm" className="label">{t.auth.confirmPassword}</label><PasswordInput id="reg-confirm" value={form.confirm} onChange={(v) => setForm((f) => ({ ...f, confirm: v }))} autoComplete="new-password" /></div>
      </div>
      <button type="submit" disabled={busy} className="btn-primary w-full mt-6 py-3.5">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}{t.auth.register}</button>
      <p className="text-center text-[13px] text-muted mt-6">{t.auth.haveAccount} <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-amber font-bold hover:underline">{t.auth.login}</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [devUrl, setDevUrl] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/auth/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      setDone(true);
      setDevUrl(data.devResetUrl || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div>
        <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.07] px-4 py-4 text-sm leading-7 text-emerald-100">{t.auth.forgotSent}</div>
        {devUrl && (
          <div className="mt-4 rounded-2xl border border-amber/25 bg-amber/[0.07] p-4 text-xs leading-6">
            <p className="text-amber font-bold mb-2">{t.auth.devResetLink}</p>
            <Link href={devUrl.replace(/^https?:\/\/[^/]+/, "")} className="text-cream underline break-all">{devUrl}</Link>
          </div>
        )}
        <Link href="/login" className="btn-outline w-full mt-6">{t.auth.login}</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <ErrorBox message={error} />
      <label htmlFor="forgot-email" className="label">{t.auth.email}</label>
      <input id="forgot-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input text-start" dir="ltr" autoComplete="email" placeholder="you@example.com" />
      <button type="submit" disabled={busy} className="btn-primary w-full mt-6 py-3.5">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}{t.auth.sendReset}</button>
      <p className="text-center text-[13px] text-muted mt-6"><Link href="/login" className="text-amber font-bold hover:underline">{t.auth.login}</Link></p>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) { setError(t.auth.passwordMismatch); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/reset-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      setDone(true);
      toast(t.auth.resetSuccess);
      window.setTimeout(() => router.push("/login"), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setBusy(false);
    }
  }

  if (!token) return <div className="rounded-2xl border border-red-400/25 bg-red-400/10 px-4 py-4 text-sm leading-7 text-red-200">{t.auth.resetInvalid} <Link href="/forgot-password" className="underline">{t.auth.forgotTitle}</Link></div>;
  if (done) return <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.07] px-4 py-4 text-sm leading-7 text-emerald-100">{t.auth.resetSuccess} <Link href="/login" className="font-bold underline">{t.auth.login}</Link></div>;

  return (
    <form onSubmit={submit} noValidate>
      <ErrorBox message={error} />
      <div className="space-y-4">
        <div><label htmlFor="reset-password" className="label">{t.auth.newPassword}</label><PasswordInput id="reset-password" value={password} onChange={setPassword} autoComplete="new-password" /><p className="text-[11px] text-muted mt-1.5">{t.auth.passwordHint}</p></div>
        <div><label htmlFor="reset-confirm" className="label">{t.auth.confirmPassword}</label><PasswordInput id="reset-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" /></div>
      </div>
      <button type="submit" disabled={busy} className="btn-primary w-full mt-6 py-3.5">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}{t.auth.resetSubmit}</button>
    </form>
  );
}

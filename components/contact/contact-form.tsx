"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { useI18n, useToast } from "@/components/providers";

export function ContactForm() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, email: form.email || null, phone: form.phone || null, subject: form.subject || null }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      setSent(true);
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
      toast(t.contact.sent);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-[26px] border border-line bg-white/[0.03] p-5 md:p-7">
      <h2 className="text-lg font-extrabold mb-5">{t.contact.formTitle}</h2>
      {error && <div role="alert" className="mb-4 rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-xs leading-6 text-red-200">{error}</div>}
      {sent && <div className="mb-4 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-xs leading-6 text-emerald-200">{t.contact.sent}</div>}
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label htmlFor="ct-name" className="label">{t.contact.name} *</label><input id="ct-name" required minLength={2} value={form.name} onChange={set("name")} className="input" autoComplete="name" /></div>
        <div><label htmlFor="ct-email" className="label">{t.contact.email}</label><input id="ct-email" type="email" value={form.email} onChange={set("email")} className="input text-start" dir="ltr" autoComplete="email" /></div>
        <div><label htmlFor="ct-phone" className="label">{t.contact.phone}</label><input id="ct-phone" value={form.phone} onChange={set("phone")} className="input text-start" dir="ltr" inputMode="tel" placeholder="09121234567" autoComplete="tel" /></div>
        <div><label htmlFor="ct-subject" className="label">{t.contact.subject}</label><input id="ct-subject" value={form.subject} onChange={set("subject")} className="input" /></div>
        <div className="sm:col-span-2"><label htmlFor="ct-message" className="label">{t.contact.message} *</label><textarea id="ct-message" required minLength={10} maxLength={2000} rows={5} value={form.message} onChange={set("message")} className="input resize-none" placeholder={t.contact.messagePlaceholder} /></div>
      </div>
      <button type="submit" disabled={busy} className="btn-primary mt-5 px-7">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}{busy ? t.contact.sending : t.contact.send}</button>
    </form>
  );
}

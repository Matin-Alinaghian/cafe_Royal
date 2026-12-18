"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { useI18n, useToast } from "@/components/providers";

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.error);
      setDone(true);
      setEmail("");
      toast(t.home.subscribed);
    } catch (error) {
      toast(error instanceof Error ? error.message : t.common.error, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={`flex flex-col sm:flex-row gap-2 ${compact ? "" : "w-full"}`}>
      <label className="sr-only" htmlFor={compact ? "newsletter-footer" : "newsletter-home"}>
        {t.checkout.email}
      </label>
      <input
        id={compact ? "newsletter-footer" : "newsletter-home"}
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={t.home.newsletterPlaceholder}
        className="input flex-1 min-w-0"
        autoComplete="email"
      />
      <button type="submit" disabled={busy} className="btn-primary shrink-0 px-6">
        {busy ? t.home.subscribing : done ? t.home.subscribe : t.home.subscribe}
        <Send className="w-4 h-4" />
      </button>
    </form>
  );
}

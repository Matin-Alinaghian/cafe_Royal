"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PackageSearch } from "lucide-react";
import { useI18n } from "@/components/providers";

export function TrackForm() {
  const { t } = useI18n();
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/orders/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderNumber, phone }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.order.trackError);
      router.push(`/order/${encodeURIComponent(data.orderNumber)}?key=${encodeURIComponent(data.accessToken)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.order.trackError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-[28px] border border-line bg-white/[0.03] p-6 md:p-8">
      {error && <div role="alert" className="mb-4 rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3 text-xs leading-6 text-red-200">{error}</div>}
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label htmlFor="track-no" className="label">{t.track.orderNumber} *</label><input id="track-no" required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} className="input text-start uppercase" dir="ltr" placeholder="RC-260101-1234" autoComplete="off" /></div>
        <div><label htmlFor="track-phone" className="label">{t.track.phone} *</label><input id="track-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} className="input text-start" dir="ltr" inputMode="tel" placeholder="09121234567" autoComplete="tel" /></div>
      </div>
      <button type="submit" disabled={busy} className="btn-primary w-full mt-5 py-3.5">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <PackageSearch className="w-4 h-4" />}{t.track.submit}</button>
      <p className="text-[11.5px] text-muted leading-6 mt-4 text-center">{t.track.note}</p>
    </form>
  );
}

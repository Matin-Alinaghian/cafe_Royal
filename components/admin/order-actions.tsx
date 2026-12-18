"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Printer, Save } from "lucide-react";
import { useToast } from "@/components/providers";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/constants";

export function OrderActions({ id, status, paymentStatus }: { id: string; status: string; paymentStatus: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [nextStatus, setNextStatus] = useState(status);
  const [nextPayment, setNextPayment] = useState(paymentStatus);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (busy) return;
    if (nextStatus === status && nextPayment === paymentStatus) { toast("تغییری انتخاب نشده است."); return; }
    if ((nextStatus === "CANCELLED" || nextStatus === "REJECTED") && !window.confirm("با لغو یا رد سفارش، موجودی و کدهای تخفیف به مشتری بازمی‌گردد. ادامه می‌دهید؟")) return;
    setBusy(true); setError("");
    try {
      const body: Record<string, string> = { id };
      if (nextStatus !== status) body.status = nextStatus;
      if (nextPayment !== paymentStatus) body.paymentStatus = nextPayment;
      const res = await fetch("/api/admin/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "به‌روزرسانی سفارش انجام نشد.");
      toast("سفارش به‌روزرسانی شد.");
      router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "به‌روزرسانی سفارش انجام نشد."); } finally { setBusy(false); }
  }

  return (
    <div className="rounded-2xl border border-line bg-white/[0.025] p-5 space-y-4">
      <h3 className="font-extrabold text-sm">تغییر وضعیت سفارش</h3>
      {error && <div className="rounded-xl border border-red-400/25 bg-red-400/10 px-3.5 py-2.5 text-[11.5px] leading-6 text-red-200">{error}</div>}
      <div><label className="label text-[11.5px]">وضعیت سفارش</label><select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="input text-[13px]">{Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v.fa}</option>)}</select></div>
      <div><label className="label text-[11.5px]">وضعیت پرداخت</label><select value={nextPayment} onChange={(e) => setNextPayment(e.target.value)} className="input text-[13px]">{Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v.fa}</option>)}</select><p className="text-[10.5px] text-muted mt-1.5">انتخاب «پرداخت شده» امتیاز وفاداری را نیز محاسبه می‌کند و رکورد پرداخت را ثبت می‌کند.</p></div>
      <button onClick={save} disabled={busy || (nextStatus === status && nextPayment === paymentStatus)} className="btn-primary w-full text-sm py-2.5">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}{busy ? "در حال ذخیره..." : "ذخیره تغییرات"}</button>
      <button onClick={() => window.print()} className="btn-outline w-full text-sm py-2.5 no-print"><Printer className="w-4 h-4" />چاپ فاکتور</button>
    </div>
  );
}

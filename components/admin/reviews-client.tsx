"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Trash2, X } from "lucide-react";
import { useToast } from "@/components/providers";
import { AdminCard, AdminEmpty } from "@/components/admin/admin-shell";
import { REVIEW_STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export type ReviewRow = { id: string; productId: string; productName: string; productSlug: string; authorName: string; rating: number; comment: string; status: string; createdAt: string };

export function ReviewsClient({ reviews }: { reviews: ReviewRow[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function setStatus(id: string, status: string) {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/reviews", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تغییر وضعیت نظر انجام نشد.");
      toast(status === "APPROVED" ? "نظر تایید و در صفحه محصول منتشر شد." : status === "REJECTED" ? "نظر رد شد." : "نظر به حالت انتظار برگشت.");
      router.refresh();
    } catch (err) { toast(err instanceof Error ? err.message : "تغییر وضعیت نظر انجام نشد.", "error"); } finally { setBusyId(null); }
  }
  async function remove(r: ReviewRow) {
    if (!window.confirm("این نظر برای همیشه حذف شود؟")) return;
    setBusyId(r.id);
    try {
      const res = await fetch("/api/admin/reviews", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: r.id }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حذف نظر انجام نشد.");
      toast("نظر حذف شد."); router.refresh();
    } catch (err) { toast(err instanceof Error ? err.message : "حذف نظر انجام نشد.", "error"); } finally { setBusyId(null); }
  }

  if (reviews.length === 0) return <AdminCard><AdminEmpty title="نظری با این فیلتر یافت نشد" text="نظرات ثبت‌شده توسط مشتریان پس از تایید شما در صفحه محصول نمایش داده می‌شوند." /></AdminCard>;
  return (
    <div className="space-y-3">
      {reviews.map((r) => { const s = REVIEW_STATUS_LABELS[r.status]; const busy = busyId === r.id; return (
        <article key={r.id} className="rounded-2xl border border-line bg-white/[0.025] p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-sm">{r.authorName}</span>
                <span className="text-amber text-xs tracking-wider" dir="ltr" aria-label={`${r.rating} از ۵`}>{"★".repeat(r.rating)}<span className="text-white/15">{"★".repeat(5 - r.rating)}</span></span>
                <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${s?.color === "green" ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : s?.color === "red" ? "border-red-400/25 bg-red-400/10 text-red-300" : "border-amber/25 bg-amber/10 text-amber"}`}>{s?.fa ?? r.status}</span>
              </div>
              <p className="text-[11px] text-muted mt-1">محصول: <a href={`/menu/${r.productSlug}`} target="_blank" className="text-amber hover:underline">{r.productName}</a> • {formatDate(r.createdAt, "fa", true)}</p>
              <p className="text-[13px] leading-8 text-cream/85 mt-2.5">{r.comment}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {r.status !== "APPROVED" && <button disabled={busy} onClick={() => setStatus(r.id, "APPROVED")} className="btn-primary text-[11.5px] px-3 py-2 !shadow-none">{busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}تایید</button>}
              {r.status !== "REJECTED" && <button disabled={busy} onClick={() => setStatus(r.id, "REJECTED")} className="btn-outline text-[11.5px] px-3 py-2"><X className="w-3.5 h-3.5" />رد</button>}
              {r.status === "REJECTED" && <button disabled={busy} onClick={() => setStatus(r.id, "PENDING")} className="btn-ghost text-[11.5px] px-3 py-2">بازگشت به انتظار</button>}
              <button disabled={busy} onClick={() => remove(r)} title="حذف نظر" className="w-8 h-8 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300 hover:border-red-400/40"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        </article>
      ); })}
    </div>
  );
}

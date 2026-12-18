"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/providers";
import { RESERVATION_STATUS_LABELS } from "@/lib/constants";
import { formatTime } from "@/lib/utils";

export type AdminReservationRow = {
  id: string; reservationNumber: string; customerName: string; customerPhone: string; customerEmail: string | null;
  date: string; timeSlot: string; partySize: number; status: string; specialRequests: string | null;
  tableName: string | null; createdAt: string;
};

const NEXT_ACTIONS: Record<string, { status: string; label: string; tone: string }[]> = {
  PENDING: [{ status: "APPROVED", label: "تایید رزرو", tone: "primary" }, { status: "REJECTED", label: "رد", tone: "danger" }],
  APPROVED: [{ status: "COMPLETED", label: "انجام شد", tone: "primary" }, { status: "NO_SHOW", label: "عدم حضور", tone: "danger" }, { status: "CANCELLED", label: "لغو", tone: "ghost" }],
  REJECTED: [{ status: "PENDING", label: "بازگشت به انتظار", tone: "ghost" }],
  CANCELLED: [{ status: "PENDING", label: "بازگشت به انتظار", tone: "ghost" }],
  COMPLETED: [],
  NO_SHOW: [],
};

export function ReservationsClient({ reservations, today }: { reservations: AdminReservationRow[]; today: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function change(id: string, status: string) {
    if (status === "CANCELLED" && !window.confirm("این رزرو لغو شود؟ میز و ظرفیت آزاد می‌شود.")) return;
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/reservations", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تغییر وضعیت رزرو انجام نشد.");
      toast(`وضعیت رزرو به «${RESERVATION_STATUS_LABELS[status]?.fa ?? status}» تغییر کرد.`);
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "تغییر وضعیت رزرو انجام نشد.", "error");
    } finally {
      setBusyId(null);
    }
  }

  if (reservations.length === 0) return <div className="py-14 text-center"><p className="text-3xl mb-3">📅</p><p className="font-bold text-sm">رزروی با این فیلترها یافت نشد</p><p className="text-xs text-muted mt-1.5">فیلتر تاریخ یا وضعیت را تغییر دهید.</p></div>;

  return (
    <div className="divide-y divide-line/60">
      {reservations.map((r) => {
        const s = RESERVATION_STATUS_LABELS[r.status];
        const isToday = r.date === today;
        return (
          <article key={r.id} className={`p-4 md:p-5 flex flex-col lg:flex-row lg:items-center gap-4 ${isToday ? "bg-amber/[0.035]" : ""}`}>
            <div className="flex items-start gap-4 flex-1 min-w-0">
              <div className={`w-[74px] shrink-0 rounded-2xl border text-center py-2.5 ${isToday ? "border-amber/40 bg-amber/10" : "border-line bg-black/20"}`}>
                <p className="text-[10px] text-muted">{new Intl.DateTimeFormat("fa-IR", { weekday: "short" }).format(new Date(`${r.date}T12:00:00`))}</p>
                <p className="text-xl font-black text-amber leading-6 mt-0.5">{new Intl.DateTimeFormat("fa-IR", { day: "numeric" }).format(new Date(`${r.date}T12:00:00`))}</p>
                <p className="text-[10px] text-muted">{new Intl.DateTimeFormat("fa-IR", { month: "long" }).format(new Date(`${r.date}T12:00:00`))}</p>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-extrabold text-sm">{r.customerName}</p>
                  <span className="text-[10.5px] text-muted" dir="ltr">{r.reservationNumber}</span>
                  <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${s?.color === "amber" ? "border-amber/25 bg-amber/10 text-amber" : s?.color === "green" ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : s?.color === "red" ? "border-red-400/25 bg-red-400/10 text-red-300" : s?.color === "blue" ? "border-sky-400/25 bg-sky-400/10 text-sky-300" : "border-white/10 bg-white/5 text-muted"}`}>{s?.fa ?? r.status}</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted mt-1.5">
                  <span>🕐 ساعت {formatTime(r.timeSlot, "fa")}</span>
                  <span>👥 {r.partySize.toLocaleString("fa-IR")} نفر</span>
                  <span>🪑 {r.tableName || (r.partySize > 0 ? "میز آزاد" : "—")}</span>
                  <a href={`tel:${r.customerPhone}`} className="text-amber hover:underline" dir="ltr">{r.customerPhone}</a>
                  {r.customerEmail && <span dir="ltr">{r.customerEmail}</span>}
                </div>
                {r.specialRequests && <p className="mt-2 text-[11.5px] leading-6 text-cream/70 bg-black/20 border border-line rounded-xl px-3 py-2 inline-block">📝 {r.specialRequests}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 lg:justify-end shrink-0">
              {(NEXT_ACTIONS[r.status] ?? []).map((a) => (
                <button key={a.status} disabled={busyId === r.id} onClick={() => change(r.id, a.status)} className={`${a.tone === "primary" ? "btn-primary" : a.tone === "danger" ? "btn-outline !border-red-400/35 !text-red-200 hover:!bg-red-400/10" : "btn-ghost"} text-xs px-3.5 py-2 disabled:opacity-50`}>
                  {busyId === r.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}{a.label}
                </button>
              ))}
              {(NEXT_ACTIONS[r.status] ?? []).length === 0 && <span className="text-[11px] text-muted">پرونده بسته شده است</span>}
            </div>
          </article>
        );
      })}
    </div>
  );
}

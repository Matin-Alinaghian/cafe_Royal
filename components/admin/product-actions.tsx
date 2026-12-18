"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { useToast } from "@/components/providers";

export function ProductDeleteButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  async function remove() {
    if (!window.confirm(`محصول «${name}» حذف شود؟ این کار قابل بازگشت نیست.`)) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/products", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حذف محصول انجام نشد.");
      toast("محصول حذف شد.");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "حذف محصول انجام نشد.", "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <button onClick={remove} disabled={busy} title="حذف محصول" className="w-8 h-8 rounded-lg border border-line grid place-items-center text-muted hover:text-red-300 hover:border-red-400/40 transition disabled:opacity-50">
      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
    </button>
  );
}

import type { LucideIcon } from "lucide-react";
import { Megaphone } from "lucide-react";

export function AdminPageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
      <div><h2 className="text-xl md:text-2xl font-black">{title}</h2>{subtitle && <p className="text-xs text-muted mt-1.5 leading-6">{subtitle}</p>}</div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function AdminCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-white/[0.025] ${className}`}>{children}</div>;
}

export function AdminStat({ label, value, hint, icon: Icon, tone = "amber" }: { label: string; value: string; hint?: string; icon?: LucideIcon; tone?: "amber" | "green" | "blue" | "red" | "purple" }) {
  const tones: Record<string, string> = { amber: "bg-amber/12 text-amber border-amber/20", green: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20", blue: "bg-sky-400/10 text-sky-300 border-sky-400/20", red: "bg-red-400/10 text-red-300 border-red-400/20", purple: "bg-purple-400/10 text-purple-300 border-purple-400/20" };
  return (
    <div className="rounded-2xl border border-line bg-gradient-to-b from-white/[0.04] to-white/[0.015] p-4 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><p className="text-[11.5px] text-muted">{label}</p><p className="text-[22px] md:text-2xl font-black mt-2 truncate">{value}</p>{hint && <p className="text-[11px] text-muted mt-1.5">{hint}</p>}</div>
        {Icon && <span className={`w-10 h-10 rounded-xl border grid place-items-center shrink-0 ${tones[tone]}`}><Icon className="w-[18px] h-[18px]" /></span>}
      </div>
    </div>
  );
}

export function AdminEmpty({ title, text }: { title: string; text?: string }) {
  return <div className="py-14 text-center"><Megaphone className="w-8 h-8 text-amber/50 mx-auto mb-3" /><p className="font-bold text-sm">{title}</p>{text && <p className="text-xs text-muted mt-1.5 leading-6">{text}</p>}</div>;
}

import {
  Award,
  CakeSlice,
  Coffee,
  Croissant,
  CupSoda,
  Heart,
  Leaf,
  Sandwich,
  ShieldCheck,
  Sparkles,
  Truck,
  CalendarCheck,
  Clock,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  truck: Truck,
  shield: ShieldCheck,
  calendar: CalendarCheck,
  coffee: Coffee,
  award: Award,
  heart: Heart,
  leaf: Leaf,
  sparkles: Sparkles,
  "cup-soda": CupSoda,
  "cake-slice": CakeSlice,
  sandwich: Sandwich,
  croissant: Croissant,
  clock: Clock,
  utensils: UtensilsCrossed,
};

export function ChoiceIcon({ name, className = "w-5 h-5" }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Coffee;
  return <Icon className={className} aria-hidden="true" />;
}

export function Stars({ rating, className = "" }: { rating: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} dir="ltr" aria-label={`${rating} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 20 20" className={`w-4 h-4 ${i <= Math.round(rating) ? "text-amber" : "text-white/15"}`} fill="currentColor" aria-hidden="true">
          <path d="M10 1.6l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.6 4.9 17.3l1-5.7-4.1-4 5.7-.8L10 1.6z" />
        </svg>
      ))}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "center" | "start";
  action?: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-4 mb-10 ${align === "center" ? "items-center text-center" : "items-start text-start"} ${action ? "md:flex-row md:items-end md:justify-between" : ""}`}>
      <div className={align === "center" ? "max-w-2xl" : "max-w-2xl"}>
        {eyebrow && (
          <span className="eyebrow mb-3">
            <span className="w-6 h-px bg-amber/60" />
            {eyebrow}
          </span>
        )}
        <h2 className="display text-3xl md:text-[42px] text-cream text-balance">{title}</h2>
        {subtitle && <p className="mt-4 text-muted leading-8 text-[15px]">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

"use client";

import { Printer } from "lucide-react";
import { useI18n } from "@/components/providers";

export function PrintButton() {
  const { t } = useI18n();
  return (
    <button type="button" onClick={() => window.print()} className="btn-outline no-print text-sm px-4 py-2.5">
      <Printer className="w-4 h-4" />
      {t.order.print}
    </button>
  );
}

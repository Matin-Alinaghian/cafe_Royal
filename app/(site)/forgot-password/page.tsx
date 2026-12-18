import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/auth-forms";
import { getDictionary, getLocale } from "@/lib/i18n";
import { localizedMetadata } from "@/lib/page-meta";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { return localizedMetadata("بازیابی رمز عبور", "Password recovery"); }

export default async function ForgotPasswordPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return <AuthShell locale={locale} title={t.auth.forgotTitle} subtitle={t.auth.forgotSubtitle}><ForgotForm /></AuthShell>;
}

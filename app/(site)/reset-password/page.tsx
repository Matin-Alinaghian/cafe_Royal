import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/auth-forms";
import { getDictionary, getLocale } from "@/lib/i18n";
import { localizedMetadata } from "@/lib/page-meta";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { return localizedMetadata("تعیین رمز عبور جدید", "Set a new password"); }
type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function ResetPasswordPage({ searchParams }: { searchParams: SP }) {
  const [locale, sp] = await Promise.all([getLocale(), searchParams]);
  const tokenRaw = Array.isArray(sp.token) ? sp.token[0] : sp.token;
  const t = getDictionary(locale);
  return <AuthShell locale={locale} title={t.auth.resetTitle} subtitle={t.auth.resetSubtitle}><ResetForm token={tokenRaw || ""} /></AuthShell>;
}

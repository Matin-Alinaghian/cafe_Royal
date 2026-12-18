import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/auth-forms";
import { getCustomerSession } from "@/lib/auth";
import { getDictionary, getLocale } from "@/lib/i18n";
import { localizedMetadata } from "@/lib/page-meta";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { return localizedMetadata("ثبت‌نام", "Sign up"); }
type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function RegisterPage({ searchParams }: { searchParams: SP }) {
  const [locale, sp, session] = await Promise.all([getLocale(), searchParams, getCustomerSession()]);
  const nextRaw = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const next = nextRaw && nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "";
  if (session) redirect(next || "/account");
  const t = getDictionary(locale);
  return <AuthShell locale={locale} title={t.auth.registerTitle} subtitle={t.auth.registerSubtitle}><RegisterForm next={next} /></AuthShell>;
}

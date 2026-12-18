import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/auth-forms";
import { getCustomerSession } from "@/lib/auth";
import { getDictionary, getLocale } from "@/lib/i18n";
import { localizedMetadata } from "@/lib/page-meta";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { return localizedMetadata("ورود", "Login"); }
type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({ searchParams }: { searchParams: SP }) {
  const [locale, sp, session] = await Promise.all([getLocale(), searchParams, getCustomerSession()]);
  const nextRaw = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const next = nextRaw && nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "";
  if (session) redirect(next || "/account");
  const t = getDictionary(locale);
  return <AuthShell locale={locale} title={t.auth.loginTitle} subtitle={t.auth.loginSubtitle}><LoginForm next={next} /></AuthShell>;
}

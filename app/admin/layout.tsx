import type { Metadata } from "next";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/admin-shell";
import { Providers } from "@/components/providers";
import { getDictionary } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "پنل مدیریت", template: "%s | پنل مدیریت کافه رویال" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdminSession();
  if (!admin) return <div dir="rtl" className="min-h-screen bg-[#100905] text-cream">{children}</div>;
  const unread = await prisma.notification.count({ where: { audience: "ADMIN", isRead: false } }).catch(() => 0);
  const dict = getDictionary("fa");
  return (
    <Providers locale="fa" dict={dict} dir="rtl">
      <AdminShell admin={admin} notificationCount={unread}>{children}</AdminShell>
    </Providers>
  );
}

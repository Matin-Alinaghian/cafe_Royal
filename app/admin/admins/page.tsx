import { redirect } from "next/navigation";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/lib/constants";
import { AdminAccessDenied } from "@/components/admin/access";
import { AdminPageHeader } from "@/components/admin/ui";
import { AdminsClient, type AdminRow, type RoleRow } from "@/components/admin/admins-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "مدیران و نقش‌ها" };

export default async function AdminAdminsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  if (!hasPermission(admin, "admins.manage")) return <AdminAccessDenied />;
  const [admins, roles] = await Promise.all([
    prisma.adminUser.findMany({ orderBy: { createdAt: "asc" }, include: { role: { select: { id: true, code: true, nameFa: true } } } }),
    prisma.role.findMany({ orderBy: { createdAt: "asc" }, include: { permissions: { include: { permission: { select: { code: true } } } } } }),
  ]);
  const adminRows: AdminRow[] = admins.map((a) => ({ id: a.id, name: a.name, email: a.email, phone: a.phone ?? "", roleId: a.role.id, roleCode: a.role.code, roleNameFa: a.role.nameFa, isActive: a.isActive, lastLoginAt: a.lastLoginAt?.toISOString() ?? null, createdAt: a.createdAt.toISOString() }));
  const roleRows: RoleRow[] = roles.map((r) => ({ id: r.id, code: r.code, nameFa: r.nameFa, nameEn: r.nameEn, description: r.description ?? "", permissions: r.code === "SUPER_ADMIN" ? ["*"] : r.permissions.map((p) => p.permission.code) }));
  return (
    <div>
      <AdminPageHeader title="مدیران و نقش‌ها" subtitle="حساب‌های مدیریتی را بسازید و دسترسی هر نقش را به بخش‌های مختلف پنل تعیین کنید (کنترل دسترسی مبتنی بر نقش — RBAC)." />
      <AdminsClient admins={adminRows} roles={roleRows} permissions={PERMISSIONS.map((p) => ({ code: p.code, group: p.group, labelFa: p.labelFa }))} currentAdminId={admin.id} />
    </div>
  );
}

import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getAdminSession, getCustomerSession, type AdminSession, type CustomerSession } from "./auth";
import { clientIp } from "./rate-limit";
import { prisma } from "./prisma";

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function fail(error: string, status = 400, extra: Record<string, unknown> = {}): NextResponse {
  return NextResponse.json({ error, ...extra }, { status });
}

export async function requireCustomer(): Promise<CustomerSession | NextResponse> {
  const session = await getCustomerSession();
  if (!session) return fail("ابتدا وارد حساب کاربری خود شوید.", 401);
  return session;
}

export async function requireAdmin(permission: string): Promise<AdminSession | NextResponse> {
  const admin = await getAdminSession();
  if (!admin) return fail("برای دسترسی به پنل مدیریت ابتدا وارد شوید.", 401);
  if (!admin.permissions.includes("*") && !admin.permissions.includes(permission)) {
    return fail("شما اجازه دسترسی به این بخش را ندارید.", 403);
  }
  return admin;
}

export function isErrorResponse(value: unknown): value is NextResponse {
  return value instanceof NextResponse;
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return null;
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function zodMessage(error: { issues: { message: string; path: (string | number)[] }[] }): string {
  return error.issues[0]?.message || "اطلاعات وارد شده معتبر نیست.";
}

export async function logActivity(
  adminId: string | null,
  action: string,
  entity: string,
  entityId?: string | null,
  details?: unknown,
  req?: Request
): Promise<void> {
  try {
    const safeDetails = details === undefined ? undefined : (JSON.parse(JSON.stringify(details)) as Prisma.InputJsonValue);
    await prisma.activityLog.create({
      data: {
        adminId: adminId ?? undefined,
        action,
        entity,
        entityId: entityId ?? undefined,
        details: safeDetails,
        ip: req ? clientIp(req) : undefined,
      },
    });
  } catch (error) {
    console.error("[activity-log]", error);
  }
}

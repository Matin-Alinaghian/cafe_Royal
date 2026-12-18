import { cache } from "react";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

const CUSTOMER_COOKIE = "rc_session";
const ADMIN_COOKIE = "rc_admin";
const SESSION_DAYS = 7;

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 24) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET must be set to a strong value in production");
    }
    return new TextEncoder().encode("royal-coffee-dev-fallback-secret-change-me");
  }
  return new TextEncoder().encode(secret);
}

export type CustomerSession = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  loyaltyPoints: number;
  role: "customer";
};

export type AdminSession = {
  id: string;
  name: string;
  email: string;
  roleCode: string;
  roleNameFa: string;
  permissions: string[];
  type: "admin";
};

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

async function signToken(payload: Record<string, unknown>, expiresIn: string): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecret());
}

async function verifyToken(token: string): Promise<Record<string, unknown> | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function createCustomerSession(userId: string, sessionVersion: number): Promise<void> {
  const token = await signToken({ sub: userId, type: "customer", v: sessionVersion }, `${SESSION_DAYS}d`);
  const jar = await cookies();
  jar.set(CUSTOMER_COOKIE, token, { ...cookieOptions, maxAge: SESSION_DAYS * 24 * 60 * 60 });
}

export async function createAdminSession(adminId: string): Promise<void> {
  const token = await signToken({ sub: adminId, type: "admin" }, `${SESSION_DAYS}d`);
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, token, { ...cookieOptions, maxAge: SESSION_DAYS * 24 * 60 * 60 });
}

export async function destroyCustomerSession(): Promise<void> {
  const jar = await cookies();
  jar.set(CUSTOMER_COOKIE, "", { ...cookieOptions, maxAge: 0 });
}

export async function destroyAdminSession(): Promise<void> {
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, "", { ...cookieOptions, maxAge: 0 });
}

async function _getCustomerSession(): Promise<CustomerSession | null> {
  try {
    const jar = await cookies();
    const token = jar.get(CUSTOMER_COOKIE)?.value;
    if (!token) return null;
    const payload = await verifyToken(token);
    if (!payload || payload.type !== "customer" || typeof payload.sub !== "string") return null;
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, phone: true, isActive: true, loyaltyPoints: true, sessionVersion: true },
    });
    if (!user || !user.isActive || user.sessionVersion !== payload.v) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      loyaltyPoints: user.loyaltyPoints,
      role: "customer",
    };
  } catch {
    return null;
  }
}

async function _getAdminSession(): Promise<AdminSession | null> {
  try {
    const jar = await cookies();
    const token = jar.get(ADMIN_COOKIE)?.value;
    if (!token) return null;
    const payload = await verifyToken(token);
    if (!payload || payload.type !== "admin" || typeof payload.sub !== "string") return null;
    const admin = await prisma.adminUser.findUnique({
      where: { id: payload.sub },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });
    if (!admin || !admin.isActive) return null;
    const permissions =
      admin.role.code === "SUPER_ADMIN"
        ? ["*"]
        : admin.role.permissions.map((rp) => rp.permission.code);
    return {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      roleCode: admin.role.code,
      roleNameFa: admin.role.nameFa,
      permissions,
      type: "admin",
    };
  } catch {
    return null;
  }
}

export function hasPermission(admin: Pick<AdminSession, "permissions">, permission: string): boolean {
  return admin.permissions.includes("*") || admin.permissions.includes(permission);
}

// Dedupe session lookups inside a single request (layout, page and metadata each ask for them).
export const getCustomerSession = cache(_getCustomerSession);
export const getAdminSession = cache(_getAdminSession);

import { destroyAdminSession, getAdminSession } from "@/lib/auth";
import { logActivity, ok } from "@/lib/api";

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (admin) await logActivity(admin.id, "LOGOUT", "auth", admin.id, undefined, req);
  await destroyAdminSession();
  return ok({ ok: true });
}

import { destroyCustomerSession } from "@/lib/auth";
import { ok } from "@/lib/api";

export async function POST() {
  await destroyCustomerSession();
  return ok({ ok: true });
}

import { fail, ok, requireAdmin, isErrorResponse } from "@/lib/api";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { UploadError, uploadImage } from "@/lib/storage";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, "upload", 40, 10 * 60 * 1000);
  if (limited) return limited;
  const admin = await getAdminSession();
  if (!admin) return fail("برای بارگذاری فایل ابتدا وارد پنل مدیریت شوید.", 401);
  if (!["products.manage", "cms.manage", "categories.manage"].some((p) => hasPermission(admin, p))) {
    return fail("شما اجازه بارگذاری تصویر را ندارید.", 403);
  }
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return fail("فایلی برای بارگذاری انتخاب نشده است.", 400);
    const result = await uploadImage(file);
    return ok(result, 201);
  } catch (error) {
    if (error instanceof UploadError) return fail(error.message, 400);
    console.error("[upload]", error);
    return fail("بارگذاری تصویر انجام نشد. لطفاً دوباره تلاش کنید.", 500);
  }
}

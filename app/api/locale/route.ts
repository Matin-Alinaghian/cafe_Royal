import { NextResponse } from "next/server";
import { localeSchema } from "@/lib/validators";
import { fail, readJson } from "@/lib/api";

export async function POST(req: Request) {
  const body = await readJson(req);
  const parsed = localeSchema.safeParse(body);
  if (!parsed.success) return fail("زبان انتخابی معتبر نیست.", 400);
  const res = NextResponse.json({ ok: true, locale: parsed.data.locale });
  res.cookies.set("rc_lang", parsed.data.locale, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}

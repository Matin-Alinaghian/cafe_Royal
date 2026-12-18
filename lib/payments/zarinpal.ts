/**
 * Zarinpal Payment Gateway (Iran) — REST v4.
 * Amounts are sent in IRR (Rial). Orders are stored in Toman, so callers multiply by 10.
 * Nothing is marked paid without a successful server-side verify call.
 */

export function zarinpalConfigured(): boolean {
  return Boolean(process.env.ZARINPAL_MERCHANT_ID?.trim());
}

function baseUrl(): string {
  return process.env.ZARINPAL_SANDBOX === "true"
    ? "https://sandbox.zarinpal.com"
    : "https://payment.zarinpal.com";
}

type ZarinpalEnvelope = {
  data?: { code?: number; authority?: string; ref_id?: number; message?: string; card_pan?: string; fee?: number } | unknown[];
  errors?: { code?: number; message?: string } | unknown[];
};

function readEnvelope(json: ZarinpalEnvelope | null): { code: number | null; data: Record<string, unknown>; message: string } {
  if (!json) return { code: null, data: {}, message: "پاسخ نامعتبر از درگاه" };
  const data = json.data && !Array.isArray(json.data) ? (json.data as Record<string, unknown>) : {};
  const errors = json.errors && !Array.isArray(json.errors) ? (json.errors as { code?: number; message?: string }) : {};
  const code = typeof data.code === "number" ? data.code : typeof errors.code === "number" ? errors.code : null;
  const message = String(errors.message || data.message || "");
  return { code, data, message };
}

export async function requestZarinpalPayment(input: {
  amountRial: number;
  description: string;
  callbackUrl: string;
  mobile?: string | null;
  email?: string | null;
}): Promise<{ ok: true; authority: string; paymentUrl: string } | { ok: false; message: string; code: number | null }> {
  if (!zarinpalConfigured()) return { ok: false, message: "درگاه پرداخت آنلاین پیکربندی نشده است.", code: null };
  try {
    const res = await fetch(`${baseUrl()}/pg/v4/payment/request.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        merchant_id: process.env.ZARINPAL_MERCHANT_ID ?? "",
        amount: input.amountRial,
        currency: "IRR",
        description: input.description,
        callback_url: input.callbackUrl,
        metadata: {
          ...(input.mobile ? { mobile: input.mobile } : {}),
          ...(input.email ? { email: input.email } : {}),
        },
      }),
    });
    const json = (await res.json().catch(() => null)) as ZarinpalEnvelope | null;
    const { code, data, message } = readEnvelope(json);
    const authority = typeof data.authority === "string" ? data.authority : "";
    if ((code === 100 || code === 101) && authority) {
      return { ok: true, authority, paymentUrl: `${baseUrl()}/pg/StartPay/${authority}` };
    }
    console.error("[zarinpal:request-failed]", code, message);
    return { ok: false, code, message: message || "درخواست پرداخت از درگاه پذیرفته نشد." };
  } catch (error) {
    console.error("[zarinpal:request-error]", error);
    return { ok: false, code: null, message: "ارتباط با درگاه پرداخت برقرار نشد." };
  }
}

export async function verifyZarinpalPayment(input: {
  amountRial: number;
  authority: string;
}): Promise<{ ok: true; refId: string; code: number; cardPan?: string } | { ok: false; code: number | null; message: string }> {
  if (!zarinpalConfigured()) return { ok: false, code: null, message: "درگاه پرداخت پیکربندی نشده است." };
  try {
    const res = await fetch(`${baseUrl()}/pg/v4/payment/verify.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        merchant_id: process.env.ZARINPAL_MERCHANT_ID ?? "",
        amount: input.amountRial,
        authority: input.authority,
      }),
    });
    const json = (await res.json().catch(() => null)) as ZarinpalEnvelope | null;
    const { code, data, message } = readEnvelope(json);
    // 100 = verified, 101 = already verified
    if ((code === 100 || code === 101) && data.ref_id !== undefined) {
      return {
        ok: true,
        refId: String(data.ref_id),
        code,
        cardPan: typeof data.card_pan === "string" ? data.card_pan : undefined,
      };
    }
    console.error("[zarinpal:verify-failed]", code, message);
    return { ok: false, code, message: message || "تایید پرداخت ناموفق بود." };
  } catch (error) {
    console.error("[zarinpal:verify-error]", error);
    return { ok: false, code: null, message: "ارتباط با درگاه پرداخت برقرار نشد." };
  }
}

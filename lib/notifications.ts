import { prisma } from "./prisma";

/**
 * Email delivery through Resend. When no API key is configured the message is logged,
 * never marked as sent. Configure RESEND_API_KEY for real delivery.
 */
export async function sendEmail(input: { to: string; subject: string; html: string }): Promise<{ sent: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY?.trim() || "";
  const from = process.env.EMAIL_FROM || "Royal Coffee <onboarding@resend.dev>";
  if (!key) {
    console.info("[email:not-configured]", input.subject, "→", input.to);
    return { sent: false, error: "email-not-configured" };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [input.to], subject: input.subject, html: input.html }),
    });
    if (!res.ok) {
      console.error("[email:failed]", res.status, await res.text().catch(() => ""));
      return { sent: false, error: `http-${res.status}` };
    }
    return { sent: true };
  } catch (error) {
    console.error("[email:error]", error);
    return { sent: false, error: "network" };
  }
}

/** SMS delivery through Kavenegar. No key means no SMS is sent (and no fake success). */
export async function sendSms(receptor: string, message: string): Promise<{ sent: boolean; error?: string }> {
  const key = process.env.KAVENEGAR_API_KEY?.trim() || "";
  const sender = process.env.KAVENEGAR_SENDER?.trim() || "";
  if (!key) {
    console.info("[sms:not-configured]", receptor, message.slice(0, 80));
    return { sent: false, error: "sms-not-configured" };
  }
  try {
    const body = new URLSearchParams({ receptor, message });
    if (sender) body.set("sender", sender);
    const res = await fetch(`https://api.kavenegar.com/v1/${encodeURIComponent(key)}/sms/send.json`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) return { sent: false, error: `http-${res.status}` };
    const json = (await res.json().catch(() => null)) as { return?: { status?: number } } | null;
    return { sent: json?.return?.status === 200 };
  } catch (error) {
    console.error("[sms:error]", error);
    return { sent: false, error: "network" };
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}

export function emailTemplate(title: string, lines: string[], link?: string): string {
  return `
  <div style="direction:rtl;font-family:Tahoma,Arial,sans-serif;background:#160D08;color:#F1E5D6;padding:32px;border-radius:16px">
    <h2 style="color:#E9A15A;margin:0 0 16px">${escapeHtml(title)}</h2>
    ${lines.map((line) => `<p style="line-height:1.9;margin:8px 0">${escapeHtml(line)}</p>`).join("")}
    ${link ? `<a href="${escapeHtml(link)}" style="display:inline-block;margin-top:16px;background:#E9A15A;color:#160D08;padding:10px 22px;border-radius:999px;text-decoration:none;font-weight:bold">مشاهده در رویال کافی</a>` : ""}
    <p style="margin-top:24px;color:#B9A794;font-size:12px">Royal Coffee — قهوه‌ای فراتر از انتظار</p>
  </div>`;
}

type CustomerNotice = {
  userId?: string | null;
  email?: string | null;
  phone?: string | null;
  type: string;
  titleFa: string;
  titleEn: string;
  bodyFa: string;
  bodyEn: string;
  link?: string | null;
  sms?: boolean;
};

/** Persist an in-app notification and send optional real email/SMS. Never throws. */
export async function notifyCustomer(input: CustomerNotice): Promise<void> {
  try {
    if (input.userId) {
      await prisma.notification.create({
        data: {
          userId: input.userId,
          audience: "CUSTOMER",
          type: input.type,
          titleFa: input.titleFa,
          titleEn: input.titleEn,
          bodyFa: input.bodyFa,
          bodyEn: input.bodyEn,
          link: input.link ?? undefined,
        },
      });
    }
    const jobs: Promise<unknown>[] = [];
    if (input.email) {
      jobs.push(sendEmail({ to: input.email, subject: input.titleFa, html: emailTemplate(input.titleFa, [input.bodyFa], input.link ?? undefined) }));
    }
    if (input.sms && input.phone) {
      jobs.push(sendSms(input.phone, `${input.titleFa}\n${input.bodyFa}`));
    }
    await Promise.allSettled(jobs);
  } catch (error) {
    console.error("[notify-customer]", error);
  }
}

type AdminNotice = {
  type: string;
  titleFa: string;
  titleEn: string;
  bodyFa: string;
  bodyEn: string;
  link?: string | null;
  sms?: boolean;
};

/** Admin in-app alert (audience=ADMIN). Optionally sends SMS to KAVENEGAR_ADMIN_PHONE. */
export async function notifyAdmins(input: AdminNotice): Promise<void> {
  try {
    await prisma.notification.create({
      data: {
        audience: "ADMIN",
        type: input.type,
        titleFa: input.titleFa,
        titleEn: input.titleEn,
        bodyFa: input.bodyFa,
        bodyEn: input.bodyEn,
        link: input.link ?? undefined,
      },
    });
    const adminPhone = process.env.KAVENEGAR_ADMIN_PHONE?.trim() || "";
    if (input.sms && adminPhone) {
      await sendSms(adminPhone, `${input.titleFa}\n${input.bodyFa}`);
    }
  } catch (error) {
    console.error("[notify-admins]", error);
  }
}

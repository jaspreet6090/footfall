import "server-only";
import { APP_NAME, CONTACT_EMAIL, EMAIL_ENABLED, EMAIL_FROM } from "@/lib/config";

// Email goes out through Resend's HTTP API (https://resend.com/docs/api-reference).
// RESEND_API_URL exists so tests can point this at a local stand-in.
const API_URL = (process.env.RESEND_API_URL ?? "https://api.resend.com").replace(/\/$/, "");
/** Resend accepts up to this many emails in one batch request. */
const BATCH_SIZE = 100;

export type Email = {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Where a reply goes. Defaults to CONTACT_EMAIL. */
  replyTo?: string;
  headers?: Record<string, string>;
  /** Named in logs instead of the subject, for a subject that holds something private. */
  logAs?: string;
};

export type SendResult = { ok: true } | { ok: false; error: string };

function payload(email: Email) {
  const replyTo = email.replyTo ?? CONTACT_EMAIL;
  return {
    from: EMAIL_FROM,
    to: [email.to],
    subject: email.subject,
    text: email.text,
    html: email.html,
    ...(replyTo ? { reply_to: replyTo } : {}),
    ...(email.headers ? { headers: email.headers } : {}),
  };
}

async function post(path: string, body: unknown, idempotencyKey?: string): Promise<SendResult> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        // Resend rejects requests that have no User-Agent.
        "User-Agent": `${APP_NAME.toLowerCase()}-app`,
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return { ok: false, error: "Couldn't reach the email service." };
  }
  if (response.ok) return { ok: true };

  let reason = "";
  try {
    const parsed = (await response.json()) as { message?: unknown };
    if (typeof parsed.message === "string") reason = parsed.message;
  } catch {
    // not JSON: the status code will have to do
  }
  return { ok: false, error: reason || `The email service answered ${response.status}.` };
}

/**
 * Sends one email. Never throws, so a failed email can't fail whatever
 * triggered it; the reason is returned and logged.
 */
export async function sendEmail(email: Email): Promise<SendResult> {
  if (!EMAIL_ENABLED) return { ok: false, error: "Email isn't set up on this server." };
  const result = await post("/emails", payload(email));
  if (!result.ok) console.error(`[footfall] email "${email.logAs ?? email.subject}" not sent: ${result.error}`);
  return result;
}

/**
 * Sends many emails, 100 per request. A request that fails counts all of its
 * emails as failed and the rest are still tried. `key` makes a repeat of the
 * same send (a retry, a double click) a no-op on Resend's side for 24 hours.
 */
export async function sendBatch(
  emails: Email[],
  key: string,
): Promise<{ sent: number; failed: number; error?: string }> {
  if (!EMAIL_ENABLED) {
    return { sent: 0, failed: emails.length, error: "Email isn't set up on this server." };
  }
  let sent = 0;
  let failed = 0;
  let error: string | undefined;
  for (let start = 0; start < emails.length; start += BATCH_SIZE) {
    const chunk = emails.slice(start, start + BATCH_SIZE);
    const result = await post("/emails/batch", chunk.map(payload), `${key}-${start / BATCH_SIZE}`);
    if (result.ok) {
      sent += chunk.length;
    } else {
      failed += chunk.length;
      error ??= result.error;
      console.error(`[footfall] batch of ${chunk.length} emails not sent: ${result.error}`);
    }
  }
  return { sent, failed, error };
}

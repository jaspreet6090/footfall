"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { sendResetLink } from "@/lib/auth/reset";
import { emailRule } from "@/lib/auth/rules";
import { EMAIL_ENABLED } from "@/lib/config";
import { clientIp } from "@/lib/ingest/parse";
import { createRateLimiter } from "@/lib/rate-limit";
import { emailLinkOrigin } from "@/lib/sites";

export type ForgotState = { error?: string; sentTo?: string; email?: string } | undefined;

// 5 requests per IP address an hour.
const limiter = createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 });

export async function requestReset(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const typed = String(formData.get("email") ?? "");
  if (!EMAIL_ENABLED) return { error: "This server can't send email, so it can't reset passwords.", email: typed };

  const parsed = emailRule.safeParse(typed);
  if (!parsed.success) return { error: parsed.error.issues[0].message, email: typed };
  if (limiter.hit(clientIp(await headers()))) {
    return { error: "That's a lot of requests in one hour. Please try again later.", email: typed };
  }

  // Looked up and sent after the response, so the answer and how long it takes
  // are the same whether or not the address has an account.
  const appUrl = await emailLinkOrigin();
  after(() => sendResetLink(parsed.data, appUrl));
  return { sentTo: parsed.data };
}

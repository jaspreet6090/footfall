"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { CONTACT_EMAIL, CONTACT_ENABLED } from "@/lib/config";
import { db, messages } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { contactEmail } from "@/lib/email/templates";
import { clientIp } from "@/lib/ingest/parse";
import { createRateLimiter } from "@/lib/rate-limit";
import { appOrigin } from "@/lib/sites";

export type ContactState =
  | { error?: string; sentTo?: string; email?: string; name?: string; message?: string }
  | undefined;

const schema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address.")),
  name: z.string().trim().max(100, "Keep your name under 100 characters."),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more: at least 10 characters.")
    .max(5000, "Keep your message under 5,000 characters."),
});

// 5 messages per IP address an hour.
const limiter = createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 });

export async function sendMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const typed = {
    email: String(formData.get("email") ?? ""),
    name: String(formData.get("name") ?? ""),
    message: String(formData.get("message") ?? ""),
  };
  if (!CONTACT_ENABLED) return { error: "The contact form is switched off on this server.", ...typed };
  // A field people never see. Whatever fills it in isn't a person, and is told it worked.
  if (String(formData.get("company") ?? "") !== "") return { sentTo: typed.email };

  const parsed = schema.safeParse(typed);
  if (!parsed.success) return { error: parsed.error.issues[0].message, ...typed };
  if (limiter.hit(clientIp(await headers()))) {
    return { error: "That's a lot of messages in one hour. Please try again later.", ...typed };
  }

  const { email, message } = parsed.data;
  const name = parsed.data.name || null;
  const user = await getCurrentUser();
  await db.insert(messages).values({
    id: randomUUID(),
    userId: user && !user.isDemo ? user.id : null,
    email,
    name,
    body: message,
  });

  if (CONTACT_EMAIL) {
    const adminUrl = `${await appOrigin()}/admin?tab=messages`;
    // The message is already saved; the email is only a nudge, sent after the response.
    after(() =>
      sendEmail({ to: CONTACT_EMAIL, replyTo: email, ...contactEmail({ name, email, body: message, adminUrl }) }),
    );
  }
  return { sentTo: email };
}

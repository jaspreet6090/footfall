"use server";

import { randomUUID } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { listSubscribers, requireAdmin } from "@/lib/admin";
import { EMAIL_ENABLED } from "@/lib/config";
import { db, messages, updates } from "@/lib/db";
import { sendBatch, sendEmail } from "@/lib/email";
import { updateEmail } from "@/lib/email/templates";
import { appOrigin } from "@/lib/sites";

export async function setMessageResolved(formData: FormData): Promise<void> {
  await requireAdmin();
  const resolved = formData.get("resolved") === "true";
  await db
    .update(messages)
    .set({ resolvedAt: resolved ? new Date() : null })
    .where(eq(messages.id, String(formData.get("id"))));
  revalidatePath("/admin");
}

export async function deleteMessage(formData: FormData): Promise<void> {
  await requireAdmin();
  await db.delete(messages).where(eq(messages.id, String(formData.get("id"))));
  revalidatePath("/admin");
}

export type UpdateState =
  | { error?: string; notice?: string; subject?: string; body?: string }
  | undefined;

const updateSchema = z.object({
  subject: z.string().trim().min(1, "Give the update a subject.").max(150, "Keep the subject under 150 characters."),
  body: z.string().trim().min(1, "Write the update first.").max(20_000, "That update is too long."),
});

/** Sends a product update: a test to the admin, or the real thing to every subscriber. */
export async function sendUpdate(_prev: UpdateState, formData: FormData): Promise<UpdateState> {
  const admin = await requireAdmin();
  const typed = { subject: String(formData.get("subject") ?? ""), body: String(formData.get("body") ?? "") };
  if (!EMAIL_ENABLED) return { error: "Email isn't set up on this server.", ...typed };

  const parsed = updateSchema.safeParse(typed);
  if (!parsed.success) return { error: parsed.error.issues[0].message, ...typed };
  const { subject, body } = parsed.data;
  const appUrl = await appOrigin();

  if (formData.get("intent") !== "send") {
    const result = await sendEmail({
      to: admin.email,
      ...updateEmail({ subject: `[Test] ${subject}`, body, appUrl, unsubscribeUrl: `${appUrl}/unsubscribe?t=test` }),
    });
    return result.ok
      ? { notice: `Test sent to ${admin.email}. Nobody else got it.`, ...typed }
      : { error: `The test wasn't sent: ${result.error}`, ...typed };
  }

  if (formData.get("confirm") !== "on") {
    return { error: "Tick the box to confirm you want to email every subscriber.", ...typed };
  }
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const [recent] = await db
    .select({ id: updates.id })
    .from(updates)
    .where(and(eq(updates.subject, subject), eq(updates.body, body), gt(updates.createdAt, hourAgo)))
    .limit(1);
  if (recent) return { error: "This exact update was already sent in the last hour.", ...typed };

  const subscribers = await listSubscribers();
  if (subscribers.length === 0) return { error: "Nobody has asked for product updates yet.", ...typed };

  // Recorded before sending, so a second click while this runs is refused above.
  const id = randomUUID();
  await db.insert(updates).values({ id, subject, body, recipients: 0, sentBy: admin.id });

  const result = await sendBatch(
    subscribers.map(({ email, token }) => {
      const query = `?t=${encodeURIComponent(token)}`;
      return {
        to: email,
        ...updateEmail({ subject, body, appUrl, unsubscribeUrl: `${appUrl}/unsubscribe${query}` }),
        headers: {
          "List-Unsubscribe": `<${appUrl}/api/unsubscribe${query}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      };
    }),
    `update-${id}`,
  );

  if (result.sent === 0) {
    // Nothing went out: forget the attempt so it can be tried again once the cause is fixed.
    await db.delete(updates).where(eq(updates.id, id));
    return { error: `Nothing was sent: ${result.error}`, ...typed };
  }
  await db.update(updates).set({ recipients: result.sent, failed: result.failed }).where(eq(updates.id, id));
  revalidatePath("/admin");
  const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
  return result.failed
    ? { error: `Sent to ${people(result.sent)}, but ${result.failed} failed: ${result.error}` }
    : { notice: `Sent to ${people(result.sent)}.` };
}

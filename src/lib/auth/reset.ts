import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, gt, lt } from "drizzle-orm";
import { beginQuery, db, passwordResets, sessions, users } from "@/lib/db";
import { DEMO_EMAIL } from "@/lib/demo";
import { sendEmail } from "@/lib/email";
import { resetEmail } from "@/lib/email/templates";
import { hashPassword } from "./password";

// "Forgot password": we email a link that holds a random token, and whoever
// opens it may choose a new password. Only works where this server can send email.

/** How long a reset link works. */
export const RESET_MINUTES = 60;
/** Links one account can be sent in an hour. */
const MAX_LINKS_PER_HOUR = 3;
/** The wait between two links to the same account. */
const RESEND_AFTER_MS = 60 * 1000;

const HOUR_MS = 60 * 60 * 1000;

function hash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Emails a reset link to the account with this address, if there is one.
 * Tells the caller nothing, so the form can't be used to find out who has an
 * account. Never throws.
 */
export async function sendResetLink(email: string, appUrl: string): Promise<void> {
  try {
    if (email === DEMO_EMAIL) return;
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (!user) return;

    const now = Date.now();
    const recent = await db
      .select({ createdAt: passwordResets.createdAt })
      .from(passwordResets)
      .where(and(eq(passwordResets.userId, user.id), gt(passwordResets.createdAt, new Date(now - HOUR_MS))))
      .orderBy(desc(passwordResets.createdAt));
    if (recent.length >= MAX_LINKS_PER_HOUR) return;
    if (recent[0] && now - recent[0].createdAt.getTime() < RESEND_AFTER_MS) return;

    const token = randomBytes(32).toString("base64url");
    const tokenHash = hash(token);
    // Stored before it is sent, so a link that arrives always works.
    await db.insert(passwordResets).values({
      tokenHash,
      userId: user.id,
      expiresAt: new Date(now + RESET_MINUTES * 60 * 1000),
    });
    const result = await sendEmail({
      to: email,
      ...resetEmail({ url: `${appUrl}/reset?t=${token}`, minutes: RESET_MINUTES, appUrl }),
    });
    if (!result.ok) await db.delete(passwordResets).where(eq(passwordResets.tokenHash, tokenHash));

    // Old links are no use to anyone.
    await db.delete(passwordResets).where(lt(passwordResets.expiresAt, new Date(now - 24 * HOUR_MS)));
  } catch (error) {
    console.error("[footfall] couldn't send a password reset link", error);
  }
}

async function linkWorks(token: string): Promise<boolean> {
  if (!token || token.length > 100) return false;
  const [row] = await db
    .select({ userId: passwordResets.userId })
    .from(passwordResets)
    .where(and(eq(passwordResets.tokenHash, hash(token)), gt(passwordResets.expiresAt, new Date())))
    .limit(1);
  return !!row;
}

/** Whether a reset link still works. For pages; changes nothing. */
export async function isResetTokenValid(token: string): Promise<boolean> {
  await beginQuery();
  return linkWorks(token);
}

/**
 * Uses up a reset link: sets the new password, signs the account out
 * everywhere and removes its other links. Returns the account's id, or null
 * when the link has run out or was already used.
 */
export async function resetPassword(token: string, password: string): Promise<string | null> {
  // Checked before the slow password hashing, so made-up links cost the server nothing.
  if (!(await linkWorks(token))) return null;
  // Hashed before the link is used up, so it is only spent once there is a password to store.
  const passwordHash = await hashPassword(password);
  const now = new Date();
  const [link] = await db
    .delete(passwordResets)
    .where(and(eq(passwordResets.tokenHash, hash(token)), gt(passwordResets.expiresAt, now)))
    .returning({ userId: passwordResets.userId });
  if (!link) return null;

  await db.update(users).set({ passwordHash, lastSignInAt: now }).where(eq(users.id, link.userId));
  await db.delete(sessions).where(eq(sessions.userId, link.userId));
  await db.delete(passwordResets).where(eq(passwordResets.userId, link.userId));
  return link.userId;
}

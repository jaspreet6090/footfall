import "server-only";
import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { newUnsubscribeToken } from "@/lib/account";
import { beginQuery, db, signups, users } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { verificationEmail } from "@/lib/email/templates";

// When this server can send email, a sign-up doesn't create an account straight
// away. It waits in `signups` until its owner types in the 6-digit code we
// emailed, so nobody gets an account for an address they can't read.

/** Says which browser a waiting sign-up belongs to. Holds a random token; the database keeps its hash. */
export const SIGNUP_COOKIE = "ff_signup";
/** How long a code works. */
export const CODE_MINUTES = 15;
/** Wrong codes allowed before a new code is needed. */
const MAX_ATTEMPTS = 5;
/** The wait between two codes to the same address. */
const RESEND_AFTER_MS = 60 * 1000;
/** Codes one address can be sent in an hour, however many browsers ask. */
const MAX_SENDS_PER_HOUR = 5;
/** A sign-up that isn't confirmed in this time is forgotten. */
const PENDING_HOURS = 24;

const HOUR_MS = 60 * 60 * 1000;

export type SendOutcome =
  | { sent: true }
  /** A code went out less than a minute ago. */
  | { sent: false; reason: "wait"; seconds: number }
  /** The hourly cap for this address is used up. */
  | { sent: false; reason: "limit" }
  /** The email service refused or couldn't be reached. */
  | { sent: false; reason: "failed" }
  /** No sign-up is waiting in this browser. */
  | { sent: false; reason: "none" };

function hash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

// Tied to the address, so a code is worthless for any other sign-up.
function hashCode(email: string, code: string): string {
  return hash(`${email}\n${code}`);
}

function sameHash(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function oldestKept(): Date {
  return new Date(Date.now() - PENDING_HOURS * HOUR_MS);
}

/** Points this browser at the sign-up for `email`, replacing whichever browser held it before. */
async function claim(email: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  await db.update(signups).set({ tokenHash: hash(token) }).where(eq(signups.email, email));
  (await cookies()).set(SIGNUP_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PENDING_HOURS * 60 * 60,
  });
}

/** Emails a fresh code to a waiting sign-up, unless one went out moments ago or the hourly cap is hit. */
async function sendCode(email: string, appUrl: string): Promise<SendOutcome> {
  const [row] = await db
    .select({ sentAt: signups.sentAt, sends: signups.sends, windowStart: signups.windowStart })
    .from(signups)
    .where(eq(signups.email, email))
    .limit(1);
  if (!row) return { sent: false, reason: "none" };

  const now = Date.now();
  const wait = RESEND_AFTER_MS - (now - row.sentAt.getTime());
  if (wait > 0) return { sent: false, reason: "wait", seconds: Math.ceil(wait / 1000) };
  const sameHour = now - row.windowStart.getTime() < HOUR_MS;
  if (sameHour && row.sends >= MAX_SENDS_PER_HOUR) return { sent: false, reason: "limit" };

  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  // Sent before it is stored: if the email fails, the previous code keeps working.
  const result = await sendEmail({
    to: email,
    ...verificationEmail({ code, minutes: CODE_MINUTES, appUrl }),
    logAs: "sign-up code", // the subject holds the code
  });
  if (!result.ok) return { sent: false, reason: "failed" };

  await db
    .update(signups)
    .set({
      codeHash: hashCode(email, code),
      expiresAt: new Date(now + CODE_MINUTES * 60 * 1000),
      attempts: 0,
      sentAt: new Date(now),
      sends: sameHour ? row.sends + 1 : 1,
      windowStart: sameHour ? row.windowStart : new Date(now),
    })
    .where(eq(signups.email, email));
  return { sent: true };
}

/**
 * Starts (or restarts) a sign-up: remembers the address and password, ties it
 * to this browser and emails a code. Signing up again with the same address
 * replaces the earlier attempt, so a stranger who typed your address can't
 * keep you out.
 */
export async function startSignup(
  input: { email: string; passwordHash: string; productUpdates: boolean },
  appUrl: string,
): Promise<SendOutcome> {
  const details = {
    passwordHash: input.passwordHash,
    productUpdates: input.productUpdates,
    createdAt: new Date(),
  };
  await db
    .insert(signups)
    .values({
      email: input.email,
      ...details,
      // Placeholders until claim() and sendCode() fill them in: no code works yet.
      tokenHash: hash(randomUUID()),
      codeHash: "",
      expiresAt: new Date(0),
      sentAt: new Date(0),
    })
    .onConflictDoUpdate({ target: signups.email, set: details });
  await claim(input.email);
  return sendCode(input.email, appUrl);
}

export type PendingSignup = { email: string; passwordHash: string; codeActive: boolean };

/** A sign-up waiting for its code, by address. Used when someone signs in before confirming. */
export async function findSignup(email: string): Promise<PendingSignup | null> {
  const [row] = await db
    .select({ email: signups.email, passwordHash: signups.passwordHash, expiresAt: signups.expiresAt })
    .from(signups)
    .where(and(eq(signups.email, email), gt(signups.createdAt, oldestKept())))
    .limit(1);
  return row ? { email: row.email, passwordHash: row.passwordHash, codeActive: row.expiresAt > new Date() } : null;
}

/** Picks a waiting sign-up back up in this browser, with a fresh code if the last one ran out. */
export async function resumeSignup(pending: PendingSignup, appUrl: string): Promise<SendOutcome> {
  await claim(pending.email);
  return pending.codeActive ? { sent: true } : sendCode(pending.email, appUrl);
}

/** The address of the sign-up waiting in this browser, or null. Cached for one request. */
export const getPendingEmail = cache(async (): Promise<string | null> => {
  const token = (await cookies()).get(SIGNUP_COOKIE)?.value;
  if (!token) return null;
  await beginQuery();
  const [row] = await db
    .select({ email: signups.email })
    .from(signups)
    .where(and(eq(signups.tokenHash, hash(token)), gt(signups.createdAt, oldestKept())))
    .limit(1);
  return row?.email ?? null;
});

export async function resendCode(appUrl: string): Promise<SendOutcome> {
  const email = await getPendingEmail();
  return email ? sendCode(email, appUrl) : { sent: false, reason: "none" };
}

/** Drops the sign-up waiting in this browser, so its owner can start again with another address. */
export async function cancelSignup(): Promise<void> {
  const email = await getPendingEmail();
  if (email) await db.delete(signups).where(eq(signups.email, email));
  (await cookies()).delete(SIGNUP_COOKIE);
}

export type ConfirmResult =
  | { status: "ok"; userId: string; email: string }
  | { status: "wrong"; triesLeft: number }
  /** The code ran out, or none was ever delivered. */
  | { status: "expired" }
  /** Too many wrong codes: a new code is needed. */
  | { status: "locked" }
  /** No sign-up is waiting in this browser. */
  | { status: "none" }
  /** An account with this address was created in the meantime. */
  | { status: "taken" };

/** Checks a typed code and, when it is right, turns the waiting sign-up into an account. */
export async function confirmSignup(code: string): Promise<ConfirmResult> {
  const email = await getPendingEmail();
  if (!email) return { status: "none" };

  // Counting the try first, in one statement, keeps parallel guesses inside the limit.
  const now = new Date();
  const [row] = await db
    .update(signups)
    .set({ attempts: sql`${signups.attempts} + 1` })
    .where(and(eq(signups.email, email), gt(signups.expiresAt, now), lt(signups.attempts, MAX_ATTEMPTS)))
    .returning({
      codeHash: signups.codeHash,
      attempts: signups.attempts,
      passwordHash: signups.passwordHash,
      productUpdates: signups.productUpdates,
    });
  if (!row) {
    const [current] = await db
      .select({ expiresAt: signups.expiresAt })
      .from(signups)
      .where(eq(signups.email, email))
      .limit(1);
    if (!current) return { status: "none" };
    return current.expiresAt > now ? { status: "locked" } : { status: "expired" };
  }
  if (!sameHash(row.codeHash, hashCode(email, code))) {
    const triesLeft = MAX_ATTEMPTS - row.attempts;
    return triesLeft > 0 ? { status: "wrong", triesLeft } : { status: "locked" };
  }

  const userId = randomUUID();
  const created = await db
    .insert(users)
    .values({
      id: userId,
      email,
      passwordHash: row.passwordHash,
      productUpdates: row.productUpdates,
      unsubscribeToken: newUnsubscribeToken(),
      lastSignInAt: now,
    })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id });
  await db.delete(signups).where(eq(signups.email, email));
  (await cookies()).delete(SIGNUP_COOKIE);
  return created.length > 0 ? { status: "ok", userId, email } : { status: "taken" };
}

/** Forgets sign-ups that were never confirmed. Cheap, so it runs alongside new sign-ups. */
export async function purgeStaleSignups(): Promise<void> {
  try {
    await db.delete(signups).where(lt(signups.createdAt, oldestKept()));
  } catch (error) {
    console.error("[footfall] couldn't clear old unconfirmed sign-ups", error);
  }
}

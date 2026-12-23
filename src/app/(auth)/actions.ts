"use server";

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { newUnsubscribeToken } from "@/lib/account";
import { db, users } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { emailRule, newPasswordRule } from "@/lib/auth/rules";
import { createSession, destroySession } from "@/lib/auth/session";
import {
  findSignup,
  purgeStaleSignups,
  resumeSignup,
  startSignup,
  type SendOutcome,
} from "@/lib/auth/signup";
import { EMAIL_ENABLED, SIGNUPS_OPEN } from "@/lib/config";
import { DEMO_EMAIL } from "@/lib/demo";
import { recordOwnGoal } from "@/lib/ingest/own";
import { clientIp } from "@/lib/ingest/parse";
import { createRateLimiter } from "@/lib/rate-limit";
import { appOrigin } from "@/lib/sites";

export type AuthState = { error?: string; email?: string; updates?: boolean } | undefined;

const signupSchema = z.object({ email: emailRule, password: newPasswordRule });

const loginSchema = z.object({ email: emailRule, password: z.string().min(1).max(200) });

// 10 failed attempts per email in 15 minutes, then wait.
const failedLogins = createRateLimiter({ limit: 10, windowMs: 15 * 60 * 1000 });

// 10 sign-ups per IP address an hour, counted only where each one sends an email.
const signupsByIp = createRateLimiter({ limit: 10, windowMs: 60 * 60 * 1000 });

// Checked when the email doesn't exist, so both paths take about as long.
let dummyHash: Promise<string> | undefined;

/** The page where the emailed code is typed in, told about a code that couldn't be sent. */
function verifyPath(outcome: SendOutcome): string {
  if (outcome.sent || outcome.reason === "wait") return "/verify";
  return outcome.reason === "limit" ? "/verify?problem=limit" : "/verify?problem=send";
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  // Product update emails are opt-in, and only offered when this server can send email.
  const updates = EMAIL_ENABLED && formData.get("updates") === "on";
  const typed = { email: String(formData.get("email") ?? ""), updates };
  if (!SIGNUPS_OPEN) {
    return { error: "Sign-ups are closed on this instance.", ...typed };
  }

  const parsed = signupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message, ...typed };
  if (parsed.data.email === DEMO_EMAIL) {
    return { error: "That email is reserved for the demo account.", ...typed };
  }

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .limit(1);
  if (existing) return { error: "An account with this email already exists.", ...typed };

  if (EMAIL_ENABLED) {
    // The address has to be confirmed first: the account is created on /verify,
    // once the code we email is typed in.
    if (signupsByIp.hit(clientIp(await headers()))) {
      return { error: "Too many sign-ups from this network. Try again in an hour.", ...typed };
    }
    const outcome = await startSignup(
      {
        email: parsed.data.email,
        passwordHash: await hashPassword(parsed.data.password),
        productUpdates: updates,
      },
      await appOrigin(),
    );
    after(purgeStaleSignups);
    redirect(verifyPath(outcome));
  }

  // No email service, so there is nothing to confirm the address with.
  const id = randomUUID();
  await db.insert(users).values({
    id,
    email: parsed.data.email,
    passwordHash: await hashPassword(parsed.data.password),
    productUpdates: updates,
    unsubscribeToken: newUnsubscribeToken(),
    lastSignInAt: new Date(),
  });
  await createSession(id);
  await recordOwnGoal("Signup", "/signup");
  redirect("/sites");
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const typedEmail = String(formData.get("email") ?? "");
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Enter your email and password.", email: typedEmail };

  const key = parsed.data.email;
  if (failedLogins.isLimited(key)) {
    return { error: "Too many attempts. Try again in 15 minutes.", email: typedEmail };
  }

  const [user] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .limit(1);

  // Someone who signed up but never typed in their code has no account yet.
  const pending = !user && EMAIL_ENABLED ? await findSignup(parsed.data.email) : null;

  dummyHash ??= hashPassword(randomUUID());
  const valid = await verifyPassword(
    parsed.data.password,
    user?.passwordHash ?? pending?.passwordHash ?? (await dummyHash),
  );
  if (!valid || (!user && !pending)) {
    failedLogins.hit(key);
    return { error: "That email and password don't match.", email: typedEmail };
  }

  failedLogins.reset(key);
  if (!user) {
    // Right password, unconfirmed address: back to the code step.
    redirect(verifyPath(await resumeSignup(pending!, await appOrigin())));
  }
  await db.update(users).set({ lastSignInAt: new Date() }).where(eq(users.id, user.id));
  await createSession(user.id);
  redirect("/sites");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

"use server";

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, users } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession } from "@/lib/auth/session";
import { SIGNUPS_OPEN } from "@/lib/config";
import { DEMO_EMAIL } from "@/lib/demo";
import { createRateLimiter } from "@/lib/rate-limit";

export type AuthState = { error?: string; email?: string } | undefined;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email("Enter a valid email address."));

const signupSchema = z.object({
  email,
  password: z
    .string()
    .min(10, "Use at least 10 characters for your password.")
    .max(200, "That password is too long."),
});

const loginSchema = z.object({ email, password: z.string().min(1).max(200) });

// 10 failed attempts per email in 15 minutes, then wait.
const failedLogins = createRateLimiter({ limit: 10, windowMs: 15 * 60 * 1000 });

// Checked when the email doesn't exist, so both paths take about as long.
let dummyHash: Promise<string> | undefined;

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const typedEmail = String(formData.get("email") ?? "");
  if (!SIGNUPS_OPEN) {
    return { error: "Sign-ups are closed on this instance.", email: typedEmail };
  }

  const parsed = signupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email: typedEmail };
  if (parsed.data.email === DEMO_EMAIL) {
    return { error: "That email is reserved for the demo account.", email: typedEmail };
  }

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .limit(1);
  if (existing) return { error: "An account with this email already exists.", email: typedEmail };

  const id = randomUUID();
  await db.insert(users).values({
    id,
    email: parsed.data.email,
    passwordHash: await hashPassword(parsed.data.password),
  });
  await createSession(id);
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

  dummyHash ??= hashPassword(randomUUID());
  const valid = await verifyPassword(parsed.data.password, user?.passwordHash ?? (await dummyHash));
  if (!user || !valid) {
    failedLogins.hit(key);
    return { error: "That email and password don't match.", email: typedEmail };
  }

  failedLogins.reset(key);
  await createSession(user.id);
  redirect("/sites");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { createSession } from "@/lib/auth/session";
import { cancelSignup, confirmSignup, resendCode } from "@/lib/auth/signup";
import { sendEmail } from "@/lib/email";
import { welcomeEmail } from "@/lib/email/templates";
import { recordOwnGoal } from "@/lib/ingest/own";
import { appOrigin } from "@/lib/sites";

/** What the last thing done on the page led to: a problem, or a new code sent. */
export type VerifyState = { error?: string; sent?: boolean } | undefined;

/**
 * The one action behind the page, so it always shows the outcome of the latest
 * step: checking the typed code, or (intent "resend") emailing a new one.
 */
export async function verifyStep(_prev: VerifyState, formData: FormData): Promise<VerifyState> {
  return formData.get("intent") === "resend" ? sendNewCode() : verifyCode(formData);
}

/** Checks the emailed code. When it is right the account is created and signed in. */
async function verifyCode(formData: FormData): Promise<VerifyState> {
  // Spaces and dashes are fine: people copy codes in all sorts of shapes.
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  if (code.length !== 6) return { error: "Enter the 6-digit code from the email." };

  const result = await confirmSignup(code);
  if (result.status === "none") redirect("/signup");
  if (result.status === "taken") redirect("/login");
  if (result.status === "expired") return { error: "That code has run out. Send a new one below." };
  if (result.status === "locked") return { error: "Too many wrong codes. Send a new one below." };
  if (result.status === "wrong") {
    const { triesLeft } = result;
    return { error: `That code isn't right. ${triesLeft} ${triesLeft === 1 ? "try" : "tries"} left.` };
  }

  await createSession(result.userId);
  await recordOwnGoal("Signup", "/signup");
  // Sent after the response, so a slow or failing email service can't hold this up.
  const appUrl = await appOrigin();
  after(() => sendEmail({ to: result.email, ...welcomeEmail({ appUrl }) }));
  redirect("/sites");
}

async function sendNewCode(): Promise<VerifyState> {
  const outcome = await resendCode(await appOrigin());
  if (outcome.sent) return { sent: true };
  if (outcome.reason === "none") redirect("/signup");
  if (outcome.reason === "wait") {
    return { error: `We just sent one. You can ask for another in ${outcome.seconds} seconds.` };
  }
  if (outcome.reason === "limit") {
    return { error: "That's a lot of codes in one hour. Please try again later." };
  }
  return { error: "We couldn't send the email just now. Please try again in a moment." };
}

/** Drops the waiting sign-up, for someone who mistyped their address. */
export async function startOver() {
  await cancelSignup();
  redirect("/signup");
}

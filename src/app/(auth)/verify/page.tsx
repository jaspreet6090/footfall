import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CODE_MINUTES, getPendingEmail } from "@/lib/auth/signup";
import { VerifyForm } from "./verify-form";

export const metadata: Metadata = { title: "Confirm your email", robots: { index: false, follow: false } };

// Shown when the code couldn't be sent, so nobody waits for an email that isn't coming.
const PROBLEMS: Record<string, string> = {
  send: "We couldn't send the email just now. Use “send a new code” below in a moment.",
  limit: "This address was sent a lot of codes in the last hour. Use the newest one, or try again later.",
};

/** The second step of sign-up: typing in the code we emailed. */
export default function VerifyPage({ searchParams }: PageProps<"/verify">) {
  return (
    <Suspense fallback={<div className="h-56 animate-pulse rounded-lg bg-accent-wash" />}>
      <Verify searchParams={searchParams} />
    </Suspense>
  );
}

async function Verify({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [email, { problem }] = await Promise.all([getPendingEmail(), searchParams]);
  // Nothing is waiting in this browser: the sign-up ran out, or was finished elsewhere.
  if (!email) redirect("/signup");

  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Check your email</h1>
      <p className="mb-6 text-sm text-ink-2">
        {problem === "send" ? "Your account needs a 6-digit code emailed to " : "We sent a 6-digit code to "}
        <span className="font-medium break-all text-ink">{email}</span>. Enter it here to finish creating
        your account. A code works for {CODE_MINUTES} minutes.
      </p>
      <VerifyForm notice={typeof problem === "string" ? PROBLEMS[problem] : undefined} />
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isResetTokenValid } from "@/lib/auth/reset";
import { MIN_PASSWORD } from "@/lib/auth/rules";
import { EMAIL_ENABLED } from "@/lib/config";
import { ExpiredLink, ResetForm } from "./reset-form";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
  // The link in the address bar is a key to the account: don't pass it on.
  referrer: "no-referrer",
};

/** Where the link in a password reset email lands. */
export default function ResetPage({ searchParams }: PageProps<"/reset">) {
  // No email, no reset links.
  if (!EMAIL_ENABLED) notFound();
  return (
    <Suspense fallback={<div className="h-44 animate-pulse rounded-lg bg-accent-wash" />}>
      <Reset searchParams={searchParams} />
    </Suspense>
  );
}

async function Reset({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { t } = await searchParams;
  const token = typeof t === "string" ? t : "";
  // Opening the link changes nothing (mail scanners open links too): only saving the form does.
  if (!(await isResetTokenValid(token))) return <ExpiredLink />;
  return <ResetForm token={token} minLength={MIN_PASSWORD} />;
}

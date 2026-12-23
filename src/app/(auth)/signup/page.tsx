import type { Metadata } from "next";
import Link from "next/link";
import { sourceGoal } from "@/components/self-tracking";
import { EMAIL_ENABLED, SIGNUPS_OPEN, SOURCE_URL } from "@/lib/config";
import { AuthForm } from "../auth-form";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Create a free account",
  description:
    "Create a free Footfall account and add privacy-friendly, cookie-free analytics to your website in under a minute.",
  path: "/signup",
});

export default function SignupPage() {
  if (!SIGNUPS_OPEN) {
    return (
      <>
        <h1 className="mb-1 text-xl font-semibold">Sign-ups are closed</h1>
        <p className="text-sm text-ink-2">
          This Footfall instance is private.{" "}
          {SOURCE_URL ? (
            <>
              It&apos;s open source, so you can{" "}
              <a
                href={SOURCE_URL}
                className="font-medium text-accent hover:underline"
                {...sourceGoal(SOURCE_URL)}
              >
                host your own
              </a>
              .
            </>
          ) : null}
        </p>
        <p className="mt-6 text-sm text-ink-2">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-accent hover:underline">
            Sign in
          </Link>
        </p>
      </>
    );
  }
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Create your account</h1>
      <p className="mb-6 text-sm text-ink-2">Add your first site in under a minute.</p>
      <AuthForm mode="signup" offerUpdates={EMAIL_ENABLED} />
      <p className="mt-4 text-center text-xs text-ink-2">
        By creating an account you agree to the{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-ink">
          terms of service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
          privacy policy
        </Link>
        .
      </p>
    </>
  );
}

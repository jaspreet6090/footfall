import type { Metadata } from "next";
import { DemoLink } from "@/components/demo-link";
import { DEMO_ENABLED, EMAIL_ENABLED, SIGNUPS_OPEN } from "@/lib/config";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: true } };

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Welcome back</h1>
      <p className="mb-6 text-sm text-ink-2">Sign in to see your sites.</p>
      <AuthForm mode="login" signupsOpen={SIGNUPS_OPEN} canReset={EMAIL_ENABLED} />
      {DEMO_ENABLED ? (
        <div className="mt-6 border-t border-line pt-6 text-center">
          <p className="mb-3 text-sm text-ink-2">Just looking around?</p>
          <DemoLink label="Explore the live demo" variant="secondary" className="w-full" />
        </div>
      ) : null}
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RESET_MINUTES } from "@/lib/auth/reset";
import { EMAIL_ENABLED } from "@/lib/config";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Forgot your password?", robots: { index: false, follow: true } };

/** Asks for an email address and sends its account a link to choose a new password. */
export default function ForgotPage() {
  // Without email there is no way to send the link.
  if (!EMAIL_ENABLED) notFound();
  return <ForgotForm minutes={RESET_MINUTES} />;
}

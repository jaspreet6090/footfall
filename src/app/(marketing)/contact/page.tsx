import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth/session";
import { CONTACT_ENABLED } from "@/lib/config";
import { pageMetadata } from "@/lib/seo";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description:
    "Ask a question, report a bug or suggest a feature for Footfall. A person reads every message and replies by email.",
  path: "/contact",
});

export default function ContactPage() {
  if (!CONTACT_ENABLED) notFound();
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Contact</h1>
      <p className="mt-4 text-lg text-pretty text-ink-2">
        Questions, bugs, feature ideas, or anything about your account. A person reads every
        message and replies by email.
      </p>
      <Card className="mt-8 p-6">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-accent-wash" />}>
          <Form />
        </Suspense>
      </Card>
    </div>
  );
}

/** Fills in the email of whoever is signed in. */
async function Form() {
  const user = await getCurrentUser();
  return <ContactForm email={user && !user.isDemo ? user.email : ""} />;
}

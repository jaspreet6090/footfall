import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui";
import { getAccount } from "@/lib/account";
import { requireUser } from "@/lib/auth/session";
import { CONTACT_ENABLED, EMAIL_ENABLED } from "@/lib/config";
import { EmailPreferencesForm } from "./account-form";

export const metadata: Metadata = { title: "Your account" };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/sites" className="mb-4 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" /> Your sites
      </Link>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Your account</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl border border-line bg-surface" />}>
        <Account />
      </Suspense>
    </div>
  );
}

const joined = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });

async function Account() {
  const user = await requireUser();
  const account = await getAccount(user.id);
  if (!account) notFound();

  return (
    <div className="grid gap-6">
      <Card className="p-6">
        <h2 className="font-semibold">Sign-in</h2>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-[8rem_1fr]">
          <dt className="text-ink-2">Email</dt>
          <dd className="break-all">{account.email}</dd>
          <dt className="text-ink-2">Member since</dt>
          <dd>{joined.format(account.createdAt)}</dd>
        </dl>
      </Card>

      {EMAIL_ENABLED ? (
        <Card className="p-6">
          <h2 className="font-semibold">Emails</h2>
          <p className="mt-1 text-sm text-ink-2">
            We always email you about important changes to the service. Anything else is up to you.
          </p>
          <div className="mt-4">
            <EmailPreferencesForm productUpdates={account.productUpdates} />
          </div>
        </Card>
      ) : null}

      {CONTACT_ENABLED ? (
        <Card className="p-6">
          <h2 className="font-semibold">Need a hand?</h2>
          <p className="mt-1 text-sm text-ink-2">
            Questions, bugs, feature ideas, or a request to delete your account:{" "}
            <Link href="/contact" className="font-medium text-accent hover:underline">
              send us a message
            </Link>
            .
          </p>
        </Card>
      ) : null}
    </div>
  );
}

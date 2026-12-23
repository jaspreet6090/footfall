"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button, Field, FormError, Input } from "@/components/ui";
import { choosePassword, type ResetState } from "./actions";

/** Shown for a link that has run out, was used already, or never existed. */
export function ExpiredLink() {
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">This link doesn&apos;t work any more</h1>
      <p className="text-sm text-ink-2">
        A reset link works once, and only for a while after it was sent. Ask for a new one and use
        it straight away.
      </p>
      <p className="mt-6 text-sm">
        <Link href="/forgot" className="font-medium text-accent hover:underline">
          Send a new link
        </Link>
      </p>
    </>
  );
}

export function ResetForm({ token, minLength }: { token: string; minLength: number }) {
  const [state, action, pending] = useActionState<ResetState, FormData>(choosePassword, undefined);

  if (state?.expired) return <ExpiredLink />;

  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Choose a new password</h1>
      <p className="mb-6 text-sm text-ink-2">
        Saving it signs you in here and signs you out everywhere else.
      </p>
      <form action={action} className="grid gap-4">
        <FormError message={state?.error} />
        <input type="hidden" name="token" value={token} />
        <Field label="New password" htmlFor="password" hint={`At least ${minLength} characters.`}>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            autoFocus
            minLength={minLength}
            required
          />
        </Field>
        <Button type="submit" disabled={pending} className="mt-2">
          {pending ? "One moment…" : "Save password and sign in"}
        </Button>
      </form>
    </>
  );
}

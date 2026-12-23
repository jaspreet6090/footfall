"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button, FormError } from "@/components/ui";
import { unsubscribe, type UnsubscribeState } from "./actions";

// Opening the link changes nothing: mail scanners open links too. The button does it.
export function UnsubscribeForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<UnsubscribeState, FormData>(unsubscribe, undefined);

  if (state?.done) {
    return (
      <>
        <h1 className="mb-1 text-xl font-semibold">You&apos;re off the list</h1>
        <p className="text-sm text-ink-2">
          We won&apos;t send you product updates again. Your account and your sites are untouched,
          and you can turn updates back on from your{" "}
          <Link href="/account" className="font-medium text-accent hover:underline">
            account page
          </Link>
          .
        </p>
      </>
    );
  }

  return (
    <form action={action} className="grid gap-4">
      <div>
        <h1 className="mb-1 text-xl font-semibold">Stop product update emails?</h1>
        <p className="text-sm text-ink-2">
          You&apos;ll stop getting emails about new Footfall features. Your account and your sites
          stay as they are.
        </p>
      </div>
      <FormError message={state?.error} />
      <input type="hidden" name="token" value={token} />
      <Button type="submit" disabled={pending}>
        {pending ? "One moment…" : "Stop these emails"}
      </Button>
    </form>
  );
}

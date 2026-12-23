"use client";

import { useActionState } from "react";
import { Button, Field, FormError, Input } from "@/components/ui";
import { sendUpdate, type UpdateState } from "./actions";

/** Write a product update, send yourself a test, then send it to every subscriber. */
export function UpdateForm({ subscribers }: { subscribers: number }) {
  const [state, action, pending] = useActionState<UpdateState, FormData>(sendUpdate, undefined);
  const people = `${subscribers} ${subscribers === 1 ? "subscriber" : "subscribers"}`;

  return (
    <form action={action} className="grid gap-4">
      <FormError message={state?.error} />
      {state?.notice ? (
        <p role="status" className="rounded-lg border border-good/30 bg-good/10 px-3 py-2 text-sm">
          {state.notice}
        </p>
      ) : null}
      <Field label="Subject" htmlFor="subject">
        <Input id="subject" name="subject" maxLength={150} required defaultValue={state?.subject} />
      </Field>
      <Field
        label="Message"
        htmlFor="body"
        hint="Plain text. Leave a blank line between paragraphs; web addresses become links. The unsubscribe link is added for you."
      >
        <textarea
          id="body"
          name="body"
          rows={12}
          required
          defaultValue={state?.body}
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-2/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        />
      </Field>
      <div>
        <Button type="submit" name="intent" value="test" variant="secondary" disabled={pending}>
          {pending ? "Sending…" : "Send a test to me"}
        </Button>
      </div>
      <div className="grid gap-3 border-t border-line pt-4">
        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" name="confirm" className="mt-0.5 size-4 accent-[var(--accent)]" />
          <span>I&apos;ve read the test. Email this to {people} now; it can&apos;t be taken back.</span>
        </label>
        <div>
          <Button type="submit" name="intent" value="send" disabled={pending || subscribers === 0}>
            {pending ? "Sending…" : `Send to ${people}`}
          </Button>
        </div>
      </div>
    </form>
  );
}

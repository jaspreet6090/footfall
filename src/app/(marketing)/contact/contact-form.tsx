"use client";

import { useActionState } from "react";
import { Button, Field, FormError, Input } from "@/components/ui";
import { sendMessage, type ContactState } from "./actions";

export function ContactForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendMessage, undefined);

  if (state?.sentTo) {
    return (
      <div role="status">
        <h2 className="font-semibold">Message sent</h2>
        <p className="mt-1 text-sm text-ink-2">
          Thanks. A person will read it and reply to <span className="break-all text-ink">{state.sentTo}</span>.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-4">
      <FormError message={state?.error} />
      <Field label="Your email" htmlFor="email" hint="Only used to reply to you.">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state?.email ?? email}
        />
      </Field>
      <Field label="Name (optional)" htmlFor="name">
        <Input id="name" name="name" autoComplete="name" maxLength={100} defaultValue={state?.name} />
      </Field>
      <Field label="Message" htmlFor="message">
        <textarea
          id="message"
          name="message"
          rows={7}
          required
          minLength={10}
          maxLength={5000}
          defaultValue={state?.message}
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-2/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        />
      </Field>
      {/* Hidden from people and screen readers; only automated form fillers complete it. */}
      <div aria-hidden className="hidden">
        <label htmlFor="company">Company</label>
        <input id="company" name="company" tabIndex={-1} autoComplete="off" />
      </div>
      <Button type="submit" disabled={pending} className="mt-2">
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}

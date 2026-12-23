"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button, Field, FormError, Input } from "@/components/ui";
import { requestReset, type ForgotState } from "./actions";

const link = "font-medium text-accent hover:underline";

export function ForgotForm({ minutes }: { minutes: number }) {
  const [state, action, pending] = useActionState<ForgotState, FormData>(requestReset, undefined);

  if (state?.sentTo) {
    return (
      <div role="status">
        <h1 className="mb-1 text-xl font-semibold">Check your email</h1>
        <p className="text-sm text-ink-2">
          If there&apos;s an account for{" "}
          <span className="font-medium break-all text-ink">{state.sentTo}</span>, a link to choose a new
          password is on its way. It works for {minutes} minutes.
        </p>
        <p className="mt-4 text-sm text-ink-2">
          Nothing after a few minutes? Look in spam, and check the address is the one you signed up
          with.
        </p>
        <p className="mt-6 text-sm">
          <Link href="/login" className={link}>
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Forgot your password?</h1>
      <p className="mb-6 text-sm text-ink-2">
        Enter the email of your account and we&apos;ll send you a link to choose a new one.
      </p>
      <form action={action} className="grid gap-4">
        <FormError message={state?.error} />
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoFocus
            required
            defaultValue={state?.email}
          />
        </Field>
        <Button type="submit" disabled={pending} className="mt-2">
          {pending ? "One moment…" : "Send reset link"}
        </Button>
        <p className="text-center text-sm text-ink-2">
          Remembered it?{" "}
          <Link href="/login" className={link}>
            Sign in
          </Link>
        </p>
      </form>
    </>
  );
}

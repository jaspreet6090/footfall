"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button, Field, FormError, Input } from "@/components/ui";
import { login, signup, type AuthState } from "./actions";

export function AuthForm({
  mode,
  signupsOpen = true,
  offerUpdates = false,
  canReset = false,
}: {
  mode: "login" | "signup";
  signupsOpen?: boolean;
  /** Sign-up only: show the opt-in for product update emails. */
  offerUpdates?: boolean;
  /** Sign-in only: link to "forgot password", where this server can email a reset link. */
  canReset?: boolean;
}) {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    mode === "login" ? login : signup,
    undefined,
  );

  return (
    <form action={action} className="grid gap-4">
      <FormError message={state?.error} />
      <Field label="Email" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state?.email}
        />
      </Field>
      <Field
        label="Password"
        htmlFor="password"
        hint={mode === "signup" ? "At least 10 characters." : undefined}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={mode === "signup" ? 10 : undefined}
          required
        />
      </Field>
      {mode === "login" && canReset ? (
        <Link href="/forgot" className="-mt-2 justify-self-end text-sm text-ink-2 hover:text-ink hover:underline">
          Forgot password?
        </Link>
      ) : null}
      {mode === "signup" && offerUpdates ? (
        <label className="flex items-start gap-2.5 text-sm text-ink-2">
          <input
            type="checkbox"
            name="updates"
            defaultChecked={state?.updates}
            className="mt-0.5 size-4 accent-[var(--accent)]"
          />
          <span>Email me when Footfall gets new features. Rare, and one click to stop.</span>
        </label>
      ) : null}
      <Button type="submit" disabled={pending} className="mt-2">
        {pending ? "One moment…" : mode === "login" ? "Sign in" : "Create account"}
      </Button>
      <p className="text-center text-sm text-ink-2">
        {mode === "login" ? (
          signupsOpen ? (
          <>
            New here?{" "}
            <Link href="/signup" className="font-medium text-accent hover:underline">
              Create an account
            </Link>
          </>
          ) : null
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-accent hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}

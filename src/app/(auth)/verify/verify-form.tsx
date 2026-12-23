"use client";

import { useActionState } from "react";
import { Button, Field, FormError, Input } from "@/components/ui";
import { startOver, verifyStep, type VerifyState } from "./actions";

const linkButton = "font-medium text-accent hover:underline disabled:opacity-60";

export function VerifyForm({ notice }: { notice?: string }) {
  // Checking a code and asking for a new one share one state, so the page
  // always shows what the latest step led to.
  const [state, action, pending] = useActionState<VerifyState, FormData>(verifyStep, undefined);

  return (
    <>
      <form action={action} className="grid gap-4">
        <FormError message={state ? state.error : notice} />
        {state?.sent ? (
          <p role="status" className="rounded-lg border border-line bg-accent-wash px-3 py-2 text-sm">
            A new code is on its way. Older codes no longer work.
          </p>
        ) : null}
        <Field label="6-digit code" htmlFor="code">
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            maxLength={12}
            placeholder="000000"
            className="text-center text-lg tracking-[0.4em] tabular-nums"
            // A complete code needs no extra click.
            onChange={(event) => {
              if (!pending && event.target.value.replace(/\D/g, "").length === 6) {
                event.target.form?.requestSubmit();
              }
            }}
          />
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? "One moment…" : "Confirm email"}
        </Button>
      </form>

      <div className="mt-6 grid gap-2 border-t border-line pt-5 text-sm text-ink-2">
        <form action={action}>
          <input type="hidden" name="intent" value="resend" />
          Nothing after a minute? Look in spam, or{" "}
          <button type="submit" disabled={pending} className={linkButton}>
            send a new code
          </button>
          .
        </form>
        <form action={startOver}>
          Wrong address?{" "}
          <button type="submit" className={linkButton}>
            Start again
          </button>
          .
        </form>
      </div>
    </>
  );
}

"use client";

import { useActionState } from "react";
import { Button, FormError } from "@/components/ui";
import { saveEmailPreferences, type AccountState } from "./actions";

export function EmailPreferencesForm({ productUpdates }: { productUpdates: boolean }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(saveEmailPreferences, undefined);

  return (
    <form action={action} className="grid gap-4">
      <FormError message={state?.error} />
      <label className="flex items-start gap-3 rounded-lg border border-line p-3 text-sm">
        <input
          type="checkbox"
          name="updates"
          defaultChecked={productUpdates}
          className="mt-0.5 size-4 accent-[var(--accent)]"
        />
        <span>
          <span className="font-medium">Product updates</span>
          <span className="block text-ink-2">
            An email when Footfall gets new features. Rare, and every one has a link that stops them.
          </span>
        </span>
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {state?.saved ? (
          <span role="status" className="text-sm text-ink-2">
            Saved.
          </span>
        ) : null}
      </div>
    </form>
  );
}

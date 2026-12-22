"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { startDemo } from "@/app/(auth)/actions";
import { Button } from "@/components/ui";

type Props = Omit<ComponentProps<typeof Button>, "type" | "children"> & { label?: string };

/** Signs the visitor in to the read-only demo account. */
export function DemoButton({ label = "Try the demo", ...props }: Props) {
  return (
    <form action={startDemo} className="contents">
      <Submit label={label} {...props} />
    </form>
  );
}

function Submit({ label, disabled, ...props }: Props) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled} aria-live="polite" {...props}>
      {pending ? "Opening the demo…" : label}
    </Button>
  );
}

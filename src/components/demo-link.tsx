import { ArrowUpRight } from "lucide-react";
import type { ComponentProps } from "react";
import { ButtonLink } from "@/components/ui";
import { cn } from "@/lib/utils";

type Props = Omit<ComponentProps<typeof ButtonLink>, "href" | "children"> & { label?: string };

/**
 * Opens the public demo dashboard in a new tab. It needs no sign-in, so
 * anyone already signed in to their own account stays signed in.
 */
export function DemoLink({ label = "Try the demo", className, ...props }: Props) {
  return (
    <ButtonLink
      href="/demo"
      target="_blank"
      rel="noopener"
      prefetch={false}
      className={cn("gap-1.5", className)}
      {...props}
    >
      {label}
      <ArrowUpRight className="size-4 opacity-70" aria-hidden />
      <span className="sr-only"> (opens in a new tab)</span>
    </ButtonLink>
  );
}

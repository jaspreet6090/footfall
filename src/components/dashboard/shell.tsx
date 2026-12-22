"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useTransition, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Navigation = { navigate: (href: string) => void };
const NavigationContext = createContext<Navigation | null>(null);

/**
 * Wraps the dashboard so that changing the period, metric or a filter keeps
 * the current numbers on screen (dimmed) until the new ones arrive, instead
 * of flashing a skeleton.
 */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const navigate = (href: string) =>
    startTransition(() => router.push(href, { scroll: false }));

  return (
    <NavigationContext value={{ navigate }}>
      <div
        aria-busy={pending}
        className={cn("transition-opacity duration-150", pending && "opacity-60")}
      >
        {children}
      </div>
    </NavigationContext>
  );
}

/** A link that navigates inside the dashboard shell. Modified clicks still open new tabs. */
export function NavLink({ href, onClick, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const nav = useContext(NavigationContext);
  return (
    <Link
      href={href}
      prefetch={false}
      scroll={false}
      onClick={(event) => {
        onClick?.(event);
        if (!nav || event.defaultPrevented || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        nav.navigate(href);
      }}
      {...props}
    />
  );
}

"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * A link that is fetched ahead only once someone shows they mean to follow it:
 * on hover, keyboard focus or touch. A plain <Link> fetches its page as soon
 * as it scrolls into view, so a page's header and footer links alone cost a
 * dozen requests on every page view, nearly all for pages nobody opens.
 * `prefetch={false}` still switches fetching ahead off altogether.
 */
export function HoverLink({
  prefetch,
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState(false);
  return (
    <Link
      prefetch={prefetch === false || !intent ? false : (prefetch ?? null)}
      onMouseEnter={(event) => {
        setIntent(true);
        onMouseEnter?.(event);
      }}
      onFocus={(event) => {
        setIntent(true);
        onFocus?.(event);
      }}
      onTouchStart={(event) => {
        setIntent(true);
        onTouchStart?.(event);
      }}
      {...props}
    />
  );
}

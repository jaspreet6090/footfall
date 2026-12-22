"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PERIODS, type Period } from "@/lib/stats/params";
import { NavLink } from "./shell";

export function PeriodPicker({ value, hrefs }: { value: Period; hrefs: Record<Period, string> }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium hover:bg-accent-wash"
      >
        {PERIODS[value]}
        <ChevronDown className="size-4 text-ink-2" />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute left-0 z-20 mt-1 w-48 rounded-lg border border-line bg-surface p-1 shadow-lg"
        >
          {(Object.keys(PERIODS) as Period[]).map((period) => (
            <NavLink
              key={period}
              role="menuitemradio"
              aria-checked={period === value}
              href={hrefs[period]}
              onClick={() => setOpen(false)}
              className="flex h-8 items-center justify-between rounded-md px-2 text-sm hover:bg-accent-wash"
            >
              {PERIODS[period]}
              {period === value ? <Check className="size-4" strokeWidth={3} /> : null}
            </NavLink>
          ))}
        </div>
      ) : null}
    </div>
  );
}

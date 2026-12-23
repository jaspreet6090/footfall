"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

/** A card with switchable views. Every view is rendered, so switching needs no data. */
export function TabbedCard({
  tabs,
  className,
}: {
  tabs: { label: string; content: React.ReactNode }[];
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const id = useId();

  return (
    <section className={cn("rounded-xl border border-line bg-surface p-5", className)}>
      <div role="tablist" className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        {tabs.map((tab, i) => (
          <button
            key={tab.label}
            role="tab"
            type="button"
            id={`${id}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${id}-panel-${i}`}
            onClick={() => setActive(i)}
            className={cn(
              "text-sm",
              i === 0 && tabs.length === 1 && "cursor-default",
              i === active ? "font-semibold text-ink" : "text-ink-2 hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div
          key={tab.label}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          hidden={i !== active}
        >
          {tab.content}
        </div>
      ))}
    </section>
  );
}

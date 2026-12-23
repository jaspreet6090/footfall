"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { buildQuery } from "@/lib/stats/params";
import { useDropdown } from "./dropdown";
import { NavLink, useDashboardParams } from "./shell";

export type SiteOption = { id: string; name: string; domain: string };

/** The dashboard title as a menu for jumping to another of the owner's sites. */
export function SiteSwitcher({
  currentId,
  name,
  sites,
}: {
  currentId: string;
  name: string;
  sites: SiteOption[];
}) {
  const { open, setOpen, root } = useDropdown();
  // Switching sites keeps the period and metric; filters name one site's pages.
  const query = buildQuery({ ...useDashboardParams(), filters: [] });

  return (
    <div ref={root} className="relative">
      <h1 className="text-2xl font-semibold tracking-tight">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          title="Switch site"
          onClick={() => setOpen((o) => !o)}
          className="-ml-2 inline-flex items-center gap-2 rounded-lg px-2 text-left hover:bg-accent-wash"
        >
          {name}
          <ChevronsUpDown className="size-4 shrink-0 text-ink-2" />
        </button>
      </h1>
      {open ? (
        <div
          role="menu"
          aria-label="Your sites"
          className="absolute left-0 z-20 mt-1 max-h-80 w-64 overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-lg"
        >
          {sites.map((site) => (
            <NavLink
              key={site.id}
              role="menuitemradio"
              aria-checked={site.id === currentId}
              href={`/sites/${site.id}${query}`}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-accent-wash"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{site.name}</span>
                <span className="block truncate text-xs text-ink-2">{site.domain}</span>
              </span>
              {site.id === currentId ? <Check className="size-4 shrink-0" strokeWidth={3} /> : null}
            </NavLink>
          ))}
        </div>
      ) : null}
    </div>
  );
}

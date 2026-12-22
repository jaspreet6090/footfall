"use client";

import { useActionState, useSyncExternalStore } from "react";
import { Button, Field, FormError, Input, Select } from "@/components/ui";
import { createSite, deleteSite, updateSite, type SiteFormState } from "./actions";

const noop = () => () => {};

/** The browser's time zone, read after hydration so server and client HTML match. */
function useBrowserTimezone(fallback: string) {
  return useSyncExternalStore(
    noop,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || fallback,
    () => fallback,
  );
}

// The list comes from the server so it renders the same on both sides. The
// selected zone is always offered even when the lists name it differently
// (ICU says Asia/Calcutta, browsers say Asia/Kolkata); the server validates it.
function TimezoneSelect({ value, zones }: { value: string; zones: string[] }) {
  const options = zones.includes(value) ? zones : [value, ...zones];
  return (
    <Select id="timezone" name="timezone" defaultValue={value} key={value}>
      {options.map((tz) => (
        <option key={tz} value={tz}>
          {tz.replaceAll("_", " ")}
        </option>
      ))}
    </Select>
  );
}

export function NewSiteForm({ timezones }: { timezones: string[] }) {
  const [state, action, pending] = useActionState<SiteFormState, FormData>(createSite, undefined);
  const timezone = useBrowserTimezone("UTC");

  return (
    <form action={action} className="grid gap-4">
      <FormError message={state?.error} />
      <Field label="Domain" htmlFor="domain" hint="Without https:// or www. Subdomains are tracked too.">
        <Input id="domain" name="domain" placeholder="example.com" required autoFocus />
      </Field>
      <Field label="Name" htmlFor="name">
        <Input id="name" name="name" placeholder="My website" required />
      </Field>
      <Field label="Time zone" htmlFor="timezone" hint="Days and hours in your reports start in this zone.">
        <TimezoneSelect value={timezone} zones={timezones} />
      </Field>
      <Button type="submit" disabled={pending} className="mt-2">
        {pending ? "Adding…" : "Add site"}
      </Button>
    </form>
  );
}

export function SiteSettingsForm({
  site,
  timezones,
}: {
  site: { id: string; name: string; timezone: string; isPublic: boolean };
  timezones: string[];
}) {
  const [state, action, pending] = useActionState<SiteFormState, FormData>(updateSite, undefined);

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="siteId" value={site.id} />
      <FormError message={state?.error} />
      <Field label="Name" htmlFor="name">
        <Input id="name" name="name" defaultValue={site.name} required />
      </Field>
      <Field label="Time zone" htmlFor="timezone">
        <TimezoneSelect value={site.timezone} zones={timezones} />
      </Field>
      <label className="flex items-start gap-3 rounded-lg border border-line p-3 text-sm">
        <input
          type="checkbox"
          name="isPublic"
          defaultChecked={site.isPublic}
          className="mt-0.5 size-4 accent-[var(--accent)]"
        />
        <span>
          <span className="font-medium">Public dashboard</span>
          <span className="block text-ink-2">
            Anyone with the share link can view this site&apos;s stats (read-only).
          </span>
        </span>
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
        {state?.saved && !pending ? (
          <span role="status" className="text-sm text-ink-2">
            Saved.
          </span>
        ) : null}
      </div>
    </form>
  );
}

export function DeleteSiteForm({ siteId, domain }: { siteId: string; domain: string }) {
  const [state, action, pending] = useActionState<SiteFormState, FormData>(deleteSite, undefined);

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="siteId" value={siteId} />
      <FormError message={state?.error} />
      <Field label={`Type ${domain} to confirm`} htmlFor="confirm">
        <Input id="confirm" name="confirm" autoComplete="off" required />
      </Field>
      <div>
        <Button type="submit" variant="danger" disabled={pending}>
          {pending ? "Deleting…" : "Delete site and all its data"}
        </Button>
      </div>
    </form>
  );
}

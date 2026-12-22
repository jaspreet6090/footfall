"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, sites } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { DEMO_READ_ONLY, DEMO_SITE } from "@/lib/demo";
import { normalizeDomain } from "@/lib/domain";
import { forgetSite } from "@/lib/ingest";
import { getOwnedSite, isValidTimezone } from "@/lib/sites";

export type SiteFormState = { error?: string; saved?: boolean } | undefined;

const siteFields = z.object({
  name: z.string().trim().min(1, "Give the site a name.").max(80),
  timezone: z.string().refine(isValidTimezone, "Pick a valid time zone."),
});

export async function createSite(_prev: SiteFormState, formData: FormData): Promise<SiteFormState> {
  const user = await requireUser();
  if (user.isDemo) return { error: DEMO_READ_ONLY };
  const fields = siteFields.safeParse({
    name: formData.get("name"),
    timezone: formData.get("timezone"),
  });
  if (!fields.success) return { error: fields.error.issues[0].message };

  const domain = normalizeDomain(String(formData.get("domain") ?? ""));
  if (!domain) return { error: "Enter a domain like example.com (no path)." };
  if (domain === DEMO_SITE.domain) return { error: `${domain} is reserved for the demo.` };

  const id = randomUUID();
  const inserted = await db
    .insert(sites)
    .values({ id, userId: user.id, domain, ...fields.data })
    .onConflictDoNothing({ target: sites.domain })
    .returning({ id: sites.id });
  if (inserted.length === 0) return { error: `${domain} has already been added.` };

  forgetSite(domain);
  redirect(`/sites/${id}`);
}

export async function updateSite(_prev: SiteFormState, formData: FormData): Promise<SiteFormState> {
  const user = await requireUser();
  if (user.isDemo) return { error: DEMO_READ_ONLY };
  const site = await getOwnedSite(String(formData.get("siteId")), user.id);
  const fields = siteFields.safeParse({
    name: formData.get("name"),
    timezone: formData.get("timezone"),
  });
  if (!fields.success) return { error: fields.error.issues[0].message };

  await db
    .update(sites)
    .set({ ...fields.data, isPublic: formData.get("isPublic") === "on" })
    .where(and(eq(sites.id, site.id), eq(sites.userId, user.id)));
  revalidatePath(`/sites/${site.id}`, "layout");
  return { saved: true };
}

export async function deleteSite(_prev: SiteFormState, formData: FormData): Promise<SiteFormState> {
  const user = await requireUser();
  if (user.isDemo) return { error: DEMO_READ_ONLY };
  const site = await getOwnedSite(String(formData.get("siteId")), user.id);
  if (normalizeDomain(String(formData.get("confirm") ?? "")) !== site.domain) {
    return { error: `Type ${site.domain} to confirm.` };
  }
  // Events go with it (on delete cascade).
  await db.delete(sites).where(and(eq(sites.id, site.id), eq(sites.userId, user.id)));
  forgetSite(site.domain);
  redirect("/sites");
}

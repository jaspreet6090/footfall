import "server-only";
import { and, count, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { newUnsubscribeToken } from "@/lib/account";
import { requireUser, type CurrentUser } from "@/lib/auth/session";
import { ADMIN_EMAILS } from "@/lib/config";
import { beginQuery, db, messages, queryRows, updates, users } from "@/lib/db";
import { DEMO_EMAIL } from "@/lib/demo";

export function isAdmin(user: { email: string } | null): boolean {
  return !!user && ADMIN_EMAILS.includes(user.email.toLowerCase());
}

/** The signed-in admin. Everyone else gets a 404, so the page doesn't give itself away. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!isAdmin(user)) notFound();
  return user;
}

// ---------------------------------------------------------------------------
// Accounts
// ---------------------------------------------------------------------------

export type AccountRow = {
  id: string;
  email: string;
  createdAt: Date;
  lastSignInAt: Date | null;
  productUpdates: boolean;
  sites: number;
  /** Sites that recorded at least one event in the last 30 days. */
  activeSites: number;
  domains: string | null;
};

type RawAccount = {
  id: string;
  email: string;
  created_at: string | Date;
  last_sign_in_at: string | Date | null;
  product_updates: boolean;
  sites: number;
  active_sites: number;
  domains: string | null;
};

/** Accounts, newest first, optionally narrowed to an email or site domain containing `search`. */
export async function listAccounts(search = ""): Promise<AccountRow[]> {
  const pattern = `%${search.trim().replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await queryRows<RawAccount>(sql`
    select u.id, u.email, u.created_at, u.product_updates,
      coalesce(u.last_sign_in_at, (select max(se.created_at) from sessions se where se.user_id = u.id)) as last_sign_in_at,
      (select count(*)::int from sites s where s.user_id = u.id) as sites,
      (select count(*)::int from sites s where s.user_id = u.id and exists (
        select 1 from events e where e.site_id = s.id and e.ts > now() - interval '30 days'
      )) as active_sites,
      (select string_agg(s.domain, ', ' order by s.created_at) from sites s where s.user_id = u.id) as domains
    from users u
    where u.email <> ${DEMO_EMAIL}
      and (u.email ilike ${pattern} or exists (
        select 1 from sites s where s.user_id = u.id and s.domain ilike ${pattern}
      ))
    order by u.created_at desc
    limit 500
  `);
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    createdAt: new Date(row.created_at),
    lastSignInAt: row.last_sign_in_at ? new Date(row.last_sign_in_at) : null,
    productUpdates: row.product_updates,
    sites: row.sites,
    activeSites: row.active_sites,
    domains: row.domains,
  }));
}

export type AccountTotals = {
  accounts: number;
  newThisWeek: number;
  withSite: number;
  receivingData: number;
  subscribers: number;
};

export async function getAccountTotals(): Promise<AccountTotals> {
  const [row] = await queryRows<{
    accounts: number;
    new_this_week: number;
    with_site: number;
    receiving_data: number;
    subscribers: number;
  }>(sql`
    select count(*)::int as accounts,
      (count(*) filter (where u.created_at > now() - interval '7 days'))::int as new_this_week,
      (count(*) filter (where exists (select 1 from sites s where s.user_id = u.id)))::int as with_site,
      (count(*) filter (where exists (
        select 1 from sites s join events e on e.site_id = s.id
        where s.user_id = u.id and e.ts > now() - interval '30 days'
      )))::int as receiving_data,
      (count(*) filter (where u.product_updates))::int as subscribers
    from users u
    where u.email <> ${DEMO_EMAIL}
  `);
  return {
    accounts: row.accounts,
    newThisWeek: row.new_this_week,
    withSite: row.with_site,
    receivingData: row.receiving_data,
    subscribers: row.subscribers,
  };
}

// ---------------------------------------------------------------------------
// Contact messages
// ---------------------------------------------------------------------------

export async function listMessages() {
  await beginQuery();
  return db.select().from(messages).orderBy(desc(messages.createdAt)).limit(200);
}

export async function countOpenMessages(): Promise<number> {
  await beginQuery();
  const [row] = await db.select({ n: count() }).from(messages).where(isNull(messages.resolvedAt));
  return row.n;
}

// ---------------------------------------------------------------------------
// Product updates
// ---------------------------------------------------------------------------

export async function listUpdates() {
  await beginQuery();
  return db.select().from(updates).orderBy(desc(updates.createdAt)).limit(20);
}

/** Everyone who asked for product updates, each with the token for their unsubscribe link. */
export async function listSubscribers(): Promise<{ email: string; token: string }[]> {
  const subscribed = and(eq(users.productUpdates, true), ne(users.email, DEMO_EMAIL));
  // Accounts older than update emails may have no token yet.
  const missing = await db
    .select({ id: users.id })
    .from(users)
    .where(and(subscribed, isNull(users.unsubscribeToken)));
  for (const { id } of missing) {
    await db.update(users).set({ unsubscribeToken: newUnsubscribeToken() }).where(eq(users.id, id));
  }
  const rows = await db
    .select({ email: users.email, token: users.unsubscribeToken })
    .from(users)
    .where(subscribed)
    .orderBy(users.createdAt);
  return rows.flatMap((row) => (row.token ? [{ email: row.email, token: row.token }] : []));
}

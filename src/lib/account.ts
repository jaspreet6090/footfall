import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { beginQuery, db, users } from "@/lib/db";

/** A fresh token for the unsubscribe link in product update emails. */
export function newUnsubscribeToken(): string {
  return randomBytes(24).toString("base64url");
}

export async function getAccount(userId: string) {
  await beginQuery();
  const [row] = await db
    .select({ email: users.email, productUpdates: users.productUpdates, createdAt: users.createdAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row ?? null;
}

/** Turns product update emails on or off for an account. */
export async function setProductUpdates(userId: string, on: boolean): Promise<void> {
  await db.update(users).set({ productUpdates: on }).where(eq(users.id, userId));
  if (on) {
    // Accounts older than update emails have no unsubscribe token yet.
    await db
      .update(users)
      .set({ unsubscribeToken: newUnsubscribeToken() })
      .where(and(eq(users.id, userId), isNull(users.unsubscribeToken)));
  }
}

/** Stops product update emails for whoever holds this link. False when the token matches nobody. */
export async function unsubscribeByToken(token: string): Promise<boolean> {
  if (!token || token.length > 100) return false;
  const rows = await db
    .update(users)
    .set({ productUpdates: false })
    .where(eq(users.unsubscribeToken, token))
    .returning({ id: users.id });
  return rows.length > 0;
}

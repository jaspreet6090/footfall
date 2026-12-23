import {
  bigint,
  boolean,
  date,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

// Mirrors db/migrations. Change the SQL first, then this file.

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  /** Opted in to product update emails. */
  productUpdates: boolean("product_updates").notNull().default(false),
  /** Goes in the unsubscribe link of each update email. */
  unsubscribeToken: text("unsubscribe_token").unique(),
  lastSignInAt: timestamp("last_sign_in_at", { withTimezone: true }),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Sign-ups waiting for their email address to be confirmed with a code. A row
 * becomes a `users` row once the code is typed in; see src/lib/auth/signup.ts.
 */
export const signups = pgTable("signups", {
  email: text("email").primaryKey(),
  passwordHash: text("password_hash").notNull(),
  productUpdates: boolean("product_updates").notNull().default(false),
  /** Hash of the token in the browser's cookie: which browser is signing up. */
  tokenHash: text("token_hash").notNull().unique(),
  codeHash: text("code_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  /** Wrong codes tried against the current code. */
  attempts: integer("attempts").notNull().default(0),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull(),
  /** Codes sent since `windowStart`, to cap them per hour. */
  sends: integer("sends").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Password reset links that were emailed and not yet used; see src/lib/auth/reset.ts. */
export const passwordResets = pgTable("password_resets", {
  /** Hash of the token in the link. */
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sites = pgTable("sites", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  domain: text("domain").notNull().unique(),
  name: text("name").notNull(),
  timezone: text("timezone").notNull().default("UTC"),
  isPublic: boolean("is_public").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Messages sent through the contact form. */
export const messages = pgTable("messages", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  email: text("email").notNull(),
  name: text("name"),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

/** Product updates that were emailed to subscribers. */
export const updates = pgTable("updates", {
  id: text("id").primaryKey(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  recipients: integer("recipients").notNull(),
  failed: integer("failed").notNull().default(0),
  sentBy: text("sent_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const salts = pgTable("salts", {
  day: date("day").primaryKey(),
  salt: text("salt").notNull(),
});

export type EventProps = Record<string, string | number | boolean>;

export const events = pgTable("events", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  siteId: text("site_id")
    .notNull()
    .references(() => sites.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  ts: timestamp("ts", { withTimezone: true }).notNull().defaultNow(),
  visitorId: text("visitor_id").notNull(),
  sessionId: text("session_id").notNull(),
  hostname: text("hostname").notNull(),
  pathname: text("pathname").notNull(),
  referrer: text("referrer"),
  source: text("source"),
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  utmContent: text("utm_content"),
  utmTerm: text("utm_term"),
  country: text("country"),
  browser: text("browser"),
  os: text("os"),
  device: text("device"),
  engagedMs: integer("engaged_ms"),
  props: jsonb("props").$type<EventProps>(),
});

export type Site = typeof sites.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Update = typeof updates.$inferSelect;
export type NewEvent = typeof events.$inferInsert;

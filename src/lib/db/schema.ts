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
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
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
export type NewEvent = typeof events.$inferInsert;

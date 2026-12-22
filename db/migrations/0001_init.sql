-- Accounts
create table users (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- Server-side sessions. id is the SHA-256 of the cookie token, so a leaked
-- database dump can't be used to sign in.
create table sessions (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_user_id_idx on sessions (user_id);

-- Websites being tracked. domain is normalised (lowercase, no www, no port).
create table sites (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  domain text not null unique,
  name text not null,
  timezone text not null default 'UTC',
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);
create index sites_user_id_idx on sites (user_id);

-- One random salt per UTC day. Old salts are deleted, so visitor ids from
-- previous days can never be linked back to an IP address or to each other.
create table salts (
  day date primary key,
  salt text not null
);

-- Raw events. No IP addresses, no cookies, no full user agents are stored.
create table events (
  id bigint generated always as identity primary key,
  site_id text not null references sites(id) on delete cascade,
  name text not null,
  ts timestamptz not null default now(),
  visitor_id text not null,
  session_id text not null,
  hostname text not null,
  pathname text not null,
  referrer text,
  source text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  country text,
  browser text,
  os text,
  device text,
  engaged_ms integer,
  props jsonb
);
create index events_site_ts_idx on events (site_id, ts);
create index events_site_visitor_ts_idx on events (site_id, visitor_id, ts);

-- Product update emails are opt-in. The token goes in each email's
-- unsubscribe link, so stopping them needs no sign-in.
alter table users add column product_updates boolean not null default false;
alter table users add column unsubscribe_token text unique;
alter table users add column last_sign_in_at timestamptz;

-- Messages sent through the contact form, read on the admin page.
create table messages (
  id text primary key,
  user_id text references users(id) on delete set null,
  email text not null,
  name text,
  body text not null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index messages_created_at_idx on messages (created_at desc);

-- One row per product update sent, so the same one isn't sent twice by accident.
create table updates (
  id text primary key,
  subject text not null,
  body text not null,
  recipients integer not null,
  failed integer not null default 0,
  sent_by text references users(id) on delete set null,
  created_at timestamptz not null default now()
);

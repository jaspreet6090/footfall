-- Password reset links. One row per link emailed; only a hash of the token in
-- the link is kept. A link works once, for an hour, and using one removes the
-- account's other links.
create table password_resets (
  token_hash text primary key,
  user_id text not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index password_resets_user_id_idx on password_resets (user_id, created_at desc);

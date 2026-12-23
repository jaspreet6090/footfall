-- Sign-ups waiting for their email address to be confirmed. A row becomes an
-- account only when its owner types in the 6-digit code we emailed; rows that
-- never do are deleted after a day, so `users` only ever holds real accounts.
-- Only hashes are kept: of the code, and of the token in the browser's cookie.
-- `sends` and `window_start` cap how many codes one address is sent in an hour.
create table signups (
  email text primary key,
  password_hash text not null,
  product_updates boolean not null default false,
  token_hash text not null unique,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  sent_at timestamptz not null,
  sends integer not null default 0,
  window_start timestamptz not null default now(),
  created_at timestamptz not null default now()
);

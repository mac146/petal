-- Petal safe copy. Run once in Supabase → SQL Editor.
-- Each row is one person's data, locked on their phone with their Petal code. Nothing here is readable.
create table if not exists public.petal_safe_copies (
  id text primary key,          -- a hash of the Petal code, never the code itself
  blob text not null,           -- the locked copy (AES-256-GCM, base64)
  updated_at timestamptz not null default now()
);

-- Only Petal's server (service key) can touch this table. The public anon key can't read or write it.
alter table public.petal_safe_copies enable row level security;

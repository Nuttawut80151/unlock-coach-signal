-- UNLOCK Coach Signal Performance
-- Run this script in Supabase SQL Editor for project:
-- https://dzpnssyyujuethxfcjxj.supabase.co
-- These tables are separate from the existing trading journal tables.

create extension if not exists pgcrypto;

create table if not exists public.unlock_coaches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  trading_style text default '',
  bio text default '',
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.unlock_signals (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.unlock_coaches(id) on delete restrict,
  signal_at timestamptz not null default now(),
  symbol text not null default 'XAUUSD',
  side text not null check (side in ('BUY','SELL')),
  entry_price numeric(18,5) not null,
  stop_loss numeric(18,5),
  tp1 numeric(18,5),
  tp2 numeric(18,5),
  tp3 numeric(18,5),
  status text not null default 'OPEN' check (status in ('OPEN','WIN','LOSS','BE')),
  tp1_hit boolean not null default false,
  tp2_hit boolean not null default false,
  tp3_hit boolean not null default false,
  evidence_url text,
  evidence_note text default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tp1_hit_requires_price check (not tp1_hit or tp1 is not null),
  constraint tp2_hit_requires_price check (not tp2_hit or tp2 is not null),
  constraint tp3_hit_requires_price check (not tp3_hit or tp3 is not null)
);

create index if not exists unlock_signals_signal_at_idx on public.unlock_signals(signal_at desc);
create index if not exists unlock_signals_coach_id_idx on public.unlock_signals(coach_id);
create index if not exists unlock_signals_status_idx on public.unlock_signals(status);

create or replace function public.unlock_set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists unlock_coaches_updated_at on public.unlock_coaches;
create trigger unlock_coaches_updated_at before update on public.unlock_coaches
for each row execute function public.unlock_set_updated_at();

drop trigger if exists unlock_signals_updated_at on public.unlock_signals;
create trigger unlock_signals_updated_at before update on public.unlock_signals
for each row execute function public.unlock_set_updated_at();

alter table public.unlock_coaches enable row level security;
alter table public.unlock_signals enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.unlock_coaches, public.unlock_signals to anon, authenticated;
grant insert, update, delete on public.unlock_coaches, public.unlock_signals to authenticated;

drop policy if exists "Public can read unlock coaches" on public.unlock_coaches;
create policy "Public can read unlock coaches" on public.unlock_coaches
for select to anon, authenticated using (true);

drop policy if exists "Authenticated users manage unlock coaches" on public.unlock_coaches;
create policy "Authenticated users manage unlock coaches" on public.unlock_coaches
for all to authenticated using (true) with check (true);

drop policy if exists "Public can read unlock signals" on public.unlock_signals;
create policy "Public can read unlock signals" on public.unlock_signals
for select to anon, authenticated using (true);

drop policy if exists "Authenticated users manage unlock signals" on public.unlock_signals;
create policy "Authenticated users manage unlock signals" on public.unlock_signals
for all to authenticated using (true) with check (true);

-- Public image buckets: evidence and coach avatars can be viewed without login.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('unlock-evidence','unlock-evidence',true,10485760,array['image/jpeg','image/png','image/webp']),
  ('unlock-avatars','unlock-avatars',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read unlock evidence" on storage.objects;
create policy "Public read unlock evidence" on storage.objects
for select to anon, authenticated using (bucket_id in ('unlock-evidence','unlock-avatars'));

drop policy if exists "Authenticated upload unlock files" on storage.objects;
create policy "Authenticated upload unlock files" on storage.objects
for insert to authenticated with check (bucket_id in ('unlock-evidence','unlock-avatars'));

drop policy if exists "Authenticated update unlock files" on storage.objects;
create policy "Authenticated update unlock files" on storage.objects
for update to authenticated using (bucket_id in ('unlock-evidence','unlock-avatars'))
with check (bucket_id in ('unlock-evidence','unlock-avatars'));

drop policy if exists "Authenticated delete unlock files" on storage.objects;
create policy "Authenticated delete unlock files" on storage.objects
for delete to authenticated using (bucket_id in ('unlock-evidence','unlock-avatars'));

-- Seed five editable coach slots. Rename and add photos from the website after login.
insert into public.unlock_coaches (name, trading_style)
select v.name, ''
from (values ('Coach 1'),('Coach 2'),('Coach 3'),('Coach 4'),('Coach 5')) as v(name)
where not exists (select 1 from public.unlock_coaches);

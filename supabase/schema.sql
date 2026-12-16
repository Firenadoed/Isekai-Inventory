-- Backpack Wars — Supabase schema for async ghost multiplayer
-- Run this once in: Supabase Dashboard -> SQL Editor -> New query -> Run

create extension if not exists pgcrypto;

-- Saved player backpacks ("ghosts") that other players can battle.
create table if not exists public.builds (
  id          uuid primary key default gen_random_uuid(),
  owner_id    text not null,               -- client-generated uuid (localStorage), see src/game/ghosts.js
  owner_name  text not null default 'Anonymous',
  round       int  not null default 1,
  rating      int  not null default 1000,  -- leaderboard-ready
  layout      jsonb not null default '[]'::jsonb,  -- [{defId,x,y,rot}, ...] on a 6x4 grid
  wins        int  not null default 0,
  losses      int  not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Chai-of-custody for results.
create table if not exists public.matches (
  id              uuid primary key default gen_random_uuid(),
  player_name     text,
  opponent_name   text,
  opponent_owner  text,
  build_id        uuid references public.builds(id) on delete set null,
  result          text not null check (result in ('win', 'loss')),
  mode            text not null default 'ghost',
  created_at      timestamptz not null default now()
);

create index if not exists builds_rating_idx on public.builds (rating desc);
create index if not exists builds_owner_idx  on public.builds (owner_id);

alter table public.builds  enable row level security;
alter table public.matches enable row level security;

-- DEMO policies: public read/write for the prototype.
-- Before a real launch, tie owner_id to auth.uid() and restrict writes.
-- (Live 1v1 / Arena rooms require login — see the profiles section below.)
drop policy if exists "builds public read"  on public.builds;
drop policy if exists "builds public write" on public.builds;
drop policy if exists "matches public read"  on public.matches;
drop policy if exists "matches public write" on public.matches;

create policy "builds public read"  on public.builds  for select using (true);
create policy "builds public write" on public.builds  for all    using (true) with check (true);
create policy "matches public read"  on public.matches for select using (true);
create policy "matches public write" on public.matches for all    using (true) with check (true);

-- ---------------------------------------------------------------------------
-- Accounts + leaderboard (added for login-gated ranked play)
-- Run the whole file again in the SQL Editor; everything is idempotent.
--
-- profiles.id = auth.users.id (Supabase Auth). A trigger creates the row on
-- signup; the client also upserts defensively on first login.
-- RLS: anyone may READ the board; a signed-in user may only INSERT/UPDATE
-- their own row. Rating writes are client-trusted in v1 (doc note in
-- src/game/auth.ts) — tighten with a server-side verifier before prizes.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Wanderer',
  rating       int  not null default 1000,
  wins         int  not null default 0,
  losses       int  not null default 0,
  updated_at   timestamptz not null default now()
);

create index if not exists profiles_rating_idx on public.profiles (rating desc);

alter table public.profiles enable row level security;

drop policy if exists "profiles public read"   on public.profiles;
drop policy if exists "profiles owner insert" on public.profiles;
drop policy if exists "profiles owner update" on public.profiles;

create policy "profiles public read"   on public.profiles for select using (true);
create policy "profiles owner insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles owner update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Auto-create a profile row when a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      split_part(coalesce(new.email, 'Wanderer'), '@', 1),
      'Wanderer'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Ranked match identity columns (auth user ids; nullable for guest ghosts).
alter table public.matches add column if not exists player_id   uuid;
alter table public.matches add column if not exists opponent_id uuid;

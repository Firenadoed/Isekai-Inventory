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
drop policy if exists "builds public read"  on public.builds;
drop policy if exists "builds public write" on public.builds;
drop policy if exists "matches public read"  on public.matches;
drop policy if exists "matches public write" on public.matches;

create policy "builds public read"  on public.builds  for select using (true);
create policy "builds public write" on public.builds  for all    using (true) with check (true);
create policy "matches public read"  on public.matches for select using (true);
create policy "matches public write" on public.matches for all    using (true) with check (true);

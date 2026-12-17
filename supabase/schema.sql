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
create index if not exists builds_round_updated_idx on public.builds (round, updated_at desc);

-- Keep at most one build snapshot per (owner_id, round) so upserts replace a
-- player's own stage snapshot instead of flooding the stage pool.
delete from public.builds a
using public.builds b
where a.owner_id = b.owner_id
  and a.round = b.round
  and (a.updated_at < b.updated_at or (a.updated_at = b.updated_at and a.id < b.id));

create unique index if not exists builds_owner_round_uidx on public.builds (owner_id, round);

-- Rolling 20-player pool per stage/round: whenever a stage exceeds 20 saved
-- player builds, evict the oldest entries so Ghost Arena stays fresh and fair.
create or replace function public.prune_round_ghosts()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  delete from public.builds
  where id in (
    select id
    from public.builds
    where round = new.round
    order by updated_at desc, id desc
    offset 20
  );
  return new;
end;
$$;

drop trigger if exists trg_prune_round_ghosts on public.builds;
create trigger trg_prune_round_ghosts
  after insert or update on public.builds
  for each row execute function public.prune_round_ghosts();

revoke all on function public.prune_round_ghosts() from public, anon, authenticated;

alter table public.builds  enable row level security;
alter table public.matches enable row level security;

-- Hardened policies: public read + validated inserts/upserts; DELETE is denied
-- from API roles (the prune_round_ghosts trigger handles rolling eviction),
-- and matches are append-only (no UPDATE or DELETE).
drop policy if exists "builds public read"    on public.builds;
drop policy if exists "builds public write"   on public.builds;
drop policy if exists "builds public insert"  on public.builds;
drop policy if exists "builds public update"  on public.builds;
drop policy if exists "matches public read"   on public.matches;
drop policy if exists "matches public write"  on public.matches;
drop policy if exists "matches public insert" on public.matches;

create policy "builds public read" on public.builds
  for select using (true);
create policy "builds public insert" on public.builds
  for insert with check (
    round >= 1 and round <= 100
    and jsonb_typeof(layout) = 'array'
    and length(owner_id) between 1 and 128
    and length(owner_name) between 1 and 64
  );
create policy "builds public update" on public.builds
  for update using (true) with check (
    round >= 1 and round <= 100
    and jsonb_typeof(layout) = 'array'
    and length(owner_id) between 1 and 128
    and length(owner_name) between 1 and 64
  );

create policy "matches public read" on public.matches
  for select using (true);
create policy "matches public insert" on public.matches
  for insert with check (
    result in ('win', 'loss')
    and length(coalesce(mode, '')) <= 32
  );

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

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Prevent clients from directly editing rating/wins/losses on public.profiles.
-- Only the server-side Elo RPCs set the transaction-local GUC below.
create or replace function public.protect_profile_stats()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('app.allow_profile_stats_write', true) is distinct from '1' then
    if tg_op = 'INSERT' then
      new.rating := 1000;
      new.wins := 0;
      new.losses := 0;
    else
      new.rating := old.rating;
      new.wins := old.wins;
      new.losses := old.losses;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_stats on public.profiles;
create trigger trg_protect_profile_stats
  before insert or update on public.profiles
  for each row execute function public.protect_profile_stats();

-- Server-side Elo RPC for Live 1v1 (SECURITY INVOKER: respects RLS, no SECURITY DEFINER exposure).
create or replace function public.record_live_1v1_result(
  p_opp_id uuid,
  p_my_name text,
  p_opp_name text,
  p_outcome text
)
returns public.profiles
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_me public.profiles;
  v_opp_rating numeric := 1000;
  v_score numeric;
  v_delta int;
  v_next public.profiles;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_outcome not in ('win', 'loss', 'draw') then
    raise exception 'Invalid outcome';
  end if;

  select * into v_me from public.profiles where id = v_uid;
  if not found then
    insert into public.profiles (id, display_name)
    values (v_uid, left(coalesce(nullif(trim(p_my_name), ''), 'Wanderer'), 24))
    on conflict (id) do nothing;
    select * into v_me from public.profiles where id = v_uid;
  end if;

  -- Cooldown guard against duplicate submissions / rating spam.
  if (v_me.wins + v_me.losses) > 0 and v_me.updated_at > now() - interval '20 seconds' then
    return v_me;
  end if;

  if p_opp_id is not null and p_opp_id <> v_uid then
    select coalesce(rating, 1000)::numeric into v_opp_rating
    from public.profiles where id = p_opp_id;
    if not found then v_opp_rating := 1000; end if;
  end if;

  v_score := case p_outcome when 'win' then 1.0 when 'draw' then 0.5 else 0.0 end;
  v_delta := round(32.0 * (v_score - (1.0 / (1.0 + power(10.0, (v_opp_rating - v_me.rating) / 400.0)))))::int;

  perform set_config('app.allow_profile_stats_write', '1', true);
  update public.profiles
  set
    rating = greatest(100, rating + v_delta),
    wins = wins + case when p_outcome = 'win' then 1 else 0 end,
    losses = losses + case when p_outcome = 'loss' then 1 else 0 end,
    updated_at = now()
  where id = v_uid
  returning * into v_next;

  insert into public.matches (player_name, opponent_name, opponent_owner, player_id, opponent_id, result, mode)
  values (
    left(coalesce(p_my_name, 'Wanderer'), 64),
    left(coalesce(p_opp_name, 'Opponent'), 64),
    p_opp_id::text,
    v_uid,
    p_opp_id,
    case when p_outcome = 'draw' then 'loss' else p_outcome end,
    'live1v1'
  );

  return v_next;
end;
$$;

-- Server-side Elo RPC for Arena Brawl (placement-scored vs opponents' average rating).
create or replace function public.record_arena_result(
  p_place int,
  p_player_count int,
  p_opp_ids uuid[]
)
returns public.profiles
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_me public.profiles;
  v_n int;
  v_place int;
  v_avg_opp numeric := 1000;
  v_score numeric;
  v_delta int;
  v_next public.profiles;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  v_n := greatest(2, least(8, coalesce(p_player_count, 2)));
  v_place := greatest(1, least(v_n, coalesce(p_place, v_n)));

  select * into v_me from public.profiles where id = v_uid;
  if not found then
    insert into public.profiles (id, display_name) values (v_uid, 'Wanderer')
    on conflict (id) do nothing;
    select * into v_me from public.profiles where id = v_uid;
  end if;

  if (v_me.wins + v_me.losses) > 0 and v_me.updated_at > now() - interval '20 seconds' then
    return v_me;
  end if;

  if p_opp_ids is not null and array_length(p_opp_ids, 1) > 0 then
    select coalesce(avg(rating), 1000)::numeric into v_avg_opp
    from public.profiles
    where id = any(p_opp_ids) and id <> v_uid;
  end if;

  v_score := (v_n - v_place)::numeric / (v_n - 1)::numeric;
  v_delta := round(32.0 * (v_score - (1.0 / (1.0 + power(10.0, (v_avg_opp - v_me.rating) / 400.0)))))::int;

  perform set_config('app.allow_profile_stats_write', '1', true);
  update public.profiles
  set
    rating = greatest(100, rating + v_delta),
    wins = wins + case when v_place = 1 then 1 else 0 end,
    losses = losses + case when v_place > 1 then 1 else 0 end,
    updated_at = now()
  where id = v_uid
  returning * into v_next;

  return v_next;
end;
$$;

revoke all on function public.record_live_1v1_result(uuid, text, text, text) from public, anon;
grant execute on function public.record_live_1v1_result(uuid, text, text, text) to authenticated;
revoke all on function public.record_arena_result(int, int, uuid[]) from public, anon;
grant execute on function public.record_arena_result(int, int, uuid[]) to authenticated;

-- Ranked match identity columns (auth user ids; nullable for guest ghosts).
alter table public.matches add column if not exists player_id   uuid;
alter table public.matches add column if not exists opponent_id uuid;

-- ---------------------------------------------------------------------------
-- Community Decks (Deck Builder shared blueprints — "Made by: <player>")
-- ---------------------------------------------------------------------------
create table if not exists public.community_decks (
  id          uuid primary key default gen_random_uuid(),
  author_id   text not null,
  author_name text not null default 'Wanderer',
  name        text not null,
  description text not null default '',
  items       jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists community_decks_created_idx on public.community_decks (created_at desc);

alter table public.community_decks enable row level security;

drop policy if exists "community_decks public read"    on public.community_decks;
drop policy if exists "community_decks public insert"  on public.community_decks;
drop policy if exists "community_decks author delete"  on public.community_decks;

create policy "community_decks public read" on public.community_decks
  for select using (true);
create policy "community_decks public insert" on public.community_decks
  for insert with check (
    length(trim(name)) between 1 and 40
    and length(trim(author_name)) between 1 and 32
    and length(author_id) between 1 and 128
    and length(description) <= 140
    and jsonb_typeof(items) = 'array'
    and jsonb_array_length(items) between 1 and 40
  );
create policy "community_decks author delete" on public.community_decks
  for delete using (auth.uid() is not null and auth.uid()::text = author_id);

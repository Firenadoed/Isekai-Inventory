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
  player_id       uuid,
  opponent_id     uuid,
  match_id        uuid,
  build_id        uuid references public.builds(id) on delete set null,
  result          text not null check (result in ('win', 'loss')),
  mode            text not null default 'ghost',
  created_at      timestamptz not null default now()
);

-- Ensure columns exist on existing databases created before ranked columns were added.
alter table public.matches add column if not exists player_id   uuid;
alter table public.matches add column if not exists opponent_id uuid;
alter table public.matches add column if not exists match_id    uuid;

create unique index if not exists matches_match_player_uidx
  on public.matches (match_id, player_id)
  where match_id is not null;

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

-- Hardened policies: public read; INSERT/UPDATE scoped to authenticated row
-- owners (guests save ghosts locally in localStorage). DELETE is denied from
-- API roles (the prune_round_ghosts trigger handles rolling eviction), and
-- rating/wins/losses are protected by trg_protect_build_stats.
drop policy if exists "builds public read"    on public.builds;
drop policy if exists "builds public write"   on public.builds;
drop policy if exists "builds public insert"  on public.builds;
drop policy if exists "builds public update"  on public.builds;
drop policy if exists "builds owner insert"   on public.builds;
drop policy if exists "builds owner update"   on public.builds;
drop policy if exists "matches public read"   on public.matches;
drop policy if exists "matches public write"  on public.matches;
drop policy if exists "matches public insert" on public.matches;
drop policy if exists "matches owner insert"  on public.matches;

create policy "builds public read" on public.builds
  for select using (true);
create policy "builds owner insert" on public.builds
  for insert to authenticated
  with check (
    (select auth.uid()) is not null
    and (select auth.uid())::text = owner_id
    and round >= 1 and round <= 100
    and jsonb_typeof(layout) = 'array'
    and length(owner_id) between 1 and 128
    and length(owner_name) between 1 and 64
  );
create policy "builds owner update" on public.builds
  for update to authenticated
  using (
    (select auth.uid()) is not null
    and (select auth.uid())::text = owner_id
  )
  with check (
    (select auth.uid()) is not null
    and (select auth.uid())::text = owner_id
    and round >= 1 and round <= 100
    and jsonb_typeof(layout) = 'array'
    and length(owner_id) between 1 and 128
    and length(owner_name) between 1 and 64
  );

create policy "matches public read" on public.matches
  for select using (true);
create policy "matches owner insert" on public.matches
  for insert to authenticated
  with check (
    (select auth.uid()) is not null
    and player_id = (select auth.uid())
    and result in ('win', 'loss')
    and mode = 'ghost'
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
create policy "profiles owner insert" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles owner update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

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

-- Prevent clients from spoofing rating/wins/losses or reassigning owner_id on
-- public.builds. Rating is synced from the owner's public.profiles row.
create or replace function public.protect_build_stats()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_profile_rating int;
begin
  if current_setting('app.allow_build_stats_write', true) is distinct from '1' then
    select rating into v_profile_rating
    from public.profiles
    where id = (select auth.uid());

    if tg_op = 'INSERT' then
      new.rating := coalesce(v_profile_rating, 1000);
      new.wins := 0;
      new.losses := 0;
    else
      new.owner_id := old.owner_id;
      new.rating := coalesce(v_profile_rating, old.rating);
      new.wins := old.wins;
      new.losses := old.losses;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_build_stats on public.builds;
create trigger trg_protect_build_stats
  before insert or update on public.builds
  for each row execute function public.protect_build_stats();

-- Mutual-attestation tables for ranked Elo settlement:
-- A match_id can only ever settle once, and only after distinct participants
-- submit matching outcomes (kills solo Elo farming and replay attacks).
create table if not exists public.ranked_matches (
  match_id     uuid primary key,
  mode         text not null check (mode in ('live1v1', 'arena')),
  participants uuid[] not null,
  status       text not null default 'open' check (status in ('open', 'settled', 'disputed')),
  created_at   timestamptz not null default now(),
  settled_at   timestamptz
);

create table if not exists public.ranked_match_reports (
  match_id    uuid not null references public.ranked_matches(match_id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  payload     jsonb not null,
  created_at  timestamptz not null default now(),
  primary key (match_id, reporter_id)
);

alter table public.ranked_matches       enable row level security;
alter table public.ranked_match_reports enable row level security;

drop policy if exists "ranked_matches participant read" on public.ranked_matches;
create policy "ranked_matches participant read" on public.ranked_matches
  for select to authenticated
  using ((select auth.uid()) = any(participants));

drop policy if exists "ranked_match_reports self read" on public.ranked_match_reports;
create policy "ranked_match_reports self read" on public.ranked_match_reports
  for select to authenticated
  using ((select auth.uid()) = reporter_id);

-- Drop legacy client-trusted Elo RPC signatures so they cannot be called.
drop function if exists public.record_live_1v1_result(uuid, text, text, text);
drop function if exists public.record_arena_result(int, int, uuid[]);

-- Server-side Elo RPC for Live 1v1 with unique match_id + mutual attestation.
-- Both distinct participants must report the same canonical winner before Elo
-- is awarded; the match_id settles at most once inside a row-locked transaction.
create or replace function public.record_live_1v1_result(
  p_match_id uuid,
  p_opp_id uuid,
  p_my_name text,
  p_opp_name text,
  p_outcome text
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_me public.profiles;
  v_p1 uuid;
  v_p2 uuid;
  v_participants uuid[];
  v_match public.ranked_matches;
  v_winner uuid;
  v_opp_report jsonb;
  v_opp_winner text;
  v_my_winner text;
  v_r1 numeric := 1000;
  v_r2 numeric := 1000;
  v_s1 numeric;
  v_s2 numeric;
  v_d1 int;
  v_d2 int;
  v_n1 text;
  v_n2 text;
  v_next public.profiles;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_match_id is null then
    raise exception 'match_id is required';
  end if;
  if p_opp_id is null or p_opp_id = v_uid then
    raise exception 'Valid distinct opponent required';
  end if;
  if p_outcome not in ('win', 'loss', 'draw') then
    raise exception 'Invalid outcome';
  end if;

  -- Ensure caller profile exists.
  insert into public.profiles (id, display_name)
  values (v_uid, left(coalesce(nullif(trim(p_my_name), ''), 'Wanderer'), 24))
  on conflict (id) do nothing;
  select * into v_me from public.profiles where id = v_uid;

  v_p1 := least(v_uid, p_opp_id);
  v_p2 := greatest(v_uid, p_opp_id);
  v_participants := array[v_p1, v_p2];

  insert into public.ranked_matches (match_id, mode, participants)
  values (p_match_id, 'live1v1', v_participants)
  on conflict (match_id) do nothing;

  select * into v_match
  from public.ranked_matches
  where match_id = p_match_id
  for update;

  if v_match.mode <> 'live1v1' or v_match.participants <> v_participants then
    raise exception 'Match participants mismatch';
  end if;

  if v_match.status <> 'open' then
    return v_me;
  end if;

  v_winner := case
    when p_outcome = 'draw' then null
    when p_outcome = 'win' then v_uid
    else p_opp_id
  end;
  v_my_winner := coalesce(v_winner::text, 'draw');

  insert into public.ranked_match_reports (match_id, reporter_id, payload)
  values (
    p_match_id,
    v_uid,
    jsonb_build_object(
      'winner', v_my_winner,
      'my_name', left(coalesce(nullif(trim(p_my_name), ''), 'Wanderer'), 64),
      'opp_name', left(coalesce(nullif(trim(p_opp_name), ''), 'Opponent'), 64)
    )
  )
  on conflict (match_id, reporter_id) do nothing;

  select payload into v_opp_report
  from public.ranked_match_reports
  where match_id = p_match_id and reporter_id = p_opp_id;

  -- Wait until both players have attested to the match result.
  if not found then
    return v_me;
  end if;

  v_opp_winner := coalesce(v_opp_report ->> 'winner', '');
  if v_opp_winner <> v_my_winner then
    update public.ranked_matches
    set status = 'disputed', settled_at = now()
    where match_id = p_match_id;
    return v_me;
  end if;

  -- Ensure opponent profile exists too.
  insert into public.profiles (id, display_name)
  values (p_opp_id, left(coalesce(nullif(trim(p_opp_name), ''), 'Wanderer'), 24))
  on conflict (id) do nothing;

  select rating, display_name into v_r1, v_n1 from public.profiles where id = v_p1 for update;
  select rating, display_name into v_r2, v_n2 from public.profiles where id = v_p2 for update;

  v_s1 := case when v_my_winner = 'draw' then 0.5 when v_my_winner = v_p1::text then 1.0 else 0.0 end;
  v_s2 := 1.0 - v_s1;
  v_d1 := round(32.0 * (v_s1 - (1.0 / (1.0 + power(10.0, (v_r2 - v_r1) / 400.0)))))::int;
  v_d2 := round(32.0 * (v_s2 - (1.0 / (1.0 + power(10.0, (v_r1 - v_r2) / 400.0)))))::int;

  perform set_config('app.allow_profile_stats_write', '1', true);

  update public.profiles
  set
    rating = greatest(100, rating + v_d1),
    wins = wins + case when v_s1 = 1.0 then 1 else 0 end,
    losses = losses + case when v_s1 = 0.0 then 1 else 0 end,
    updated_at = now()
  where id = v_p1;

  update public.profiles
  set
    rating = greatest(100, rating + v_d2),
    wins = wins + case when v_s2 = 1.0 then 1 else 0 end,
    losses = losses + case when v_s2 = 0.0 then 1 else 0 end,
    updated_at = now()
  where id = v_p2;

  insert into public.matches (match_id, player_name, opponent_name, opponent_owner, player_id, opponent_id, result, mode)
  values
    (p_match_id, left(coalesce(v_n1, 'Wanderer'), 64), left(coalesce(v_n2, 'Opponent'), 64), v_p2::text, v_p1, v_p2, case when v_s1 = 1.0 then 'win' else 'loss' end, 'live1v1'),
    (p_match_id, left(coalesce(v_n2, 'Wanderer'), 64), left(coalesce(v_n1, 'Opponent'), 64), v_p1::text, v_p2, v_p1, case when v_s2 = 1.0 then 'win' else 'loss' end, 'live1v1')
  on conflict (match_id, player_id) where match_id is not null do nothing;

  update public.ranked_matches
  set status = 'settled', settled_at = now()
  where match_id = p_match_id;

  select * into v_next from public.profiles where id = v_uid;
  return v_next;
end;
$$;

-- Server-side Elo RPC for Arena Brawl with unique match_id + majority attestation.
-- Settles once a strict majority (>= 2 distinct participants) submit identical
-- canonical standings for the same match_id.
create or replace function public.record_arena_result(
  p_match_id uuid,
  p_standings jsonb
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_me public.profiles;
  v_participants uuid[];
  v_n int;
  v_canonical jsonb;
  v_match public.ranked_matches;
  v_agree_count int;
  v_total_reports int;
  v_pid uuid;
  v_place int;
  v_my_rating numeric;
  v_avg_opp numeric;
  v_score numeric;
  v_delta int;
  v_next public.profiles;
  v_entry record;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_match_id is null then
    raise exception 'match_id is required';
  end if;
  if p_standings is null or jsonb_typeof(p_standings) <> 'array' then
    raise exception 'Standings array required';
  end if;

  -- Canonicalize standings sorted by participant UUID and validate shape.
  with parsed as (
    select
      (elem ->> 'id')::uuid as pid,
      (elem ->> 'place')::int as place
    from jsonb_array_elements(p_standings) as elem
    where (elem ->> 'id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      and (elem ->> 'place') ~ '^[0-9]+$'
  ),
  dedup as (
    select distinct on (pid) pid, place
    from parsed
    order by pid
  )
  select
    array_agg(pid order by pid),
    jsonb_agg(jsonb_build_object('id', pid::text, 'place', place) order by pid)
  into v_participants, v_canonical
  from dedup;

  v_n := coalesce(array_length(v_participants, 1), 0);
  if v_n < 2 or v_n > 8 then
    raise exception 'Arena requires 2 to 8 distinct participants';
  end if;
  if not (v_uid = any(v_participants)) then
    raise exception 'Caller must be a match participant';
  end if;

  insert into public.profiles (id, display_name) values (v_uid, 'Wanderer')
  on conflict (id) do nothing;
  select * into v_me from public.profiles where id = v_uid;

  insert into public.ranked_matches (match_id, mode, participants)
  values (p_match_id, 'arena', v_participants)
  on conflict (match_id) do nothing;

  select * into v_match
  from public.ranked_matches
  where match_id = p_match_id
  for update;

  if v_match.mode <> 'arena' or v_match.participants <> v_participants then
    raise exception 'Match participants mismatch';
  end if;

  if v_match.status <> 'open' then
    return v_me;
  end if;

  insert into public.ranked_match_reports (match_id, reporter_id, payload)
  values (p_match_id, v_uid, v_canonical)
  on conflict (match_id, reporter_id) do nothing;

  select count(*) into v_total_reports
  from public.ranked_match_reports
  where match_id = p_match_id;

  select count(*) into v_agree_count
  from public.ranked_match_reports
  where match_id = p_match_id and payload = v_canonical;

  -- Require at least 2 agreeing distinct participants and a strict majority.
  if v_agree_count < 2 or (v_agree_count * 2) <= v_n then
    if v_total_reports >= v_n then
      update public.ranked_matches
      set status = 'disputed', settled_at = now()
      where match_id = p_match_id;
    end if;
    return v_me;
  end if;

  -- Ensure all participant profiles exist before computing deltas.
  foreach v_pid in array v_participants loop
    insert into public.profiles (id, display_name) values (v_pid, 'Wanderer')
    on conflict (id) do nothing;
  end loop;

  -- Snapshot pre-match ratings and lock rows in deterministic UUID order.
  create temp table if not exists _arena_snap (
    pid uuid primary key,
    rating numeric not null,
    place int not null
  ) on commit drop;
  truncate table _arena_snap;

  insert into _arena_snap (pid, rating, place)
  select
    p.id,
    p.rating::numeric,
    greatest(1, least(v_n, (e ->> 'place')::int))
  from jsonb_array_elements(v_canonical) as e
  join public.profiles p on p.id = (e ->> 'id')::uuid
  order by p.id
  for update of p;

  perform set_config('app.allow_profile_stats_write', '1', true);

  for v_entry in select pid, rating, place from _arena_snap order by pid loop
    select coalesce(avg(rating), 1000)::numeric into v_avg_opp
    from _arena_snap where pid <> v_entry.pid;

    v_score := (v_n - v_entry.place)::numeric / (v_n - 1)::numeric;
    v_delta := round(32.0 * (v_score - (1.0 / (1.0 + power(10.0, (v_avg_opp - v_entry.rating) / 400.0)))))::int;

    update public.profiles
    set
      rating = greatest(100, rating + v_delta),
      wins = wins + case when v_entry.place = 1 then 1 else 0 end,
      losses = losses + case when v_entry.place > 1 then 1 else 0 end,
      updated_at = now()
    where id = v_entry.pid;
  end loop;

  update public.ranked_matches
  set status = 'settled', settled_at = now()
  where match_id = p_match_id;

  select * into v_next from public.profiles where id = v_uid;
  return v_next;
end;
$$;

revoke all on function public.record_live_1v1_result(uuid, uuid, text, text, text) from public, anon;
grant execute on function public.record_live_1v1_result(uuid, uuid, text, text, text) to authenticated;
revoke all on function public.record_arena_result(uuid, jsonb) from public, anon;
grant execute on function public.record_arena_result(uuid, jsonb) to authenticated;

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
drop policy if exists "community_decks owner insert"   on public.community_decks;
drop policy if exists "community_decks author delete"  on public.community_decks;

create policy "community_decks public read" on public.community_decks
  for select using (true);
create policy "community_decks owner insert" on public.community_decks
  for insert to authenticated
  with check (
    (select auth.uid()) is not null
    and (select auth.uid())::text = author_id
    and length(trim(name)) between 1 and 40
    and length(trim(author_name)) between 1 and 32
    and length(author_id) between 1 and 128
    and length(description) <= 140
    and jsonb_typeof(items) = 'array'
    and jsonb_array_length(items) between 1 and 40
  );
create policy "community_decks author delete" on public.community_decks
  for delete to authenticated
  using ((select auth.uid()) is not null and (select auth.uid())::text = author_id);

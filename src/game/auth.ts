// Account auth + leaderboard profiles (Supabase Auth + public.profiles).
//
// Login is REQUIRED for Live 1v1 / Live Arena rooms (ranked play) and is
// what ties a leaderboard row to a stable identity. Solo Monster/Ghost
// modes stay frictionless for guests. Rating updates are client-trusted
// in v1 (same trust model as the ghost results): the match protocol is
// deterministic, so both clients agree on the outcome; a future hardening
// step would verify results server-side.
import { supabaseClient } from "./supabaseClient.ts";

export interface Profile {
  id: string;
  display_name: string;
  rating: number;
  wins: number;
  losses: number;
  updated_at?: string;
}

export const PROFILE_START_RATING = 1000;
const ELO_K = 32;

export function eloDelta(myRating: number, oppRating: number, score: number): number {
  const expected = 1 / (1 + Math.pow(10, (oppRating - myRating) / 400));
  return Math.round(ELO_K * (score - expected));
}

/** Arena: score scales with placement (1st = 1 ... last = 0) vs the field's average rating. */
export function arenaDelta(myRating: number, avgOppRating: number, place: number, playerCount: number): number {
  const n = Math.max(2, playerCount);
  const score = (n - Math.min(Math.max(1, place), n)) / (n - 1);
  return eloDelta(myRating, avgOppRating, score);
}

function defaultDisplayName(user: { email?: string; user_metadata?: Record<string, unknown> } | null): string {
  const meta = user?.user_metadata || {};
  const fromMeta = typeof meta.display_name === "string" && meta.display_name.trim() ? meta.display_name.trim() : "";
  if (fromMeta) return fromMeta.slice(0, 24);
  const email = user?.email || "";
  const prefix = email.split("@")[0].trim();
  return (prefix || "Wanderer").slice(0, 24);
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  if (!supabaseClient) return null;
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id,display_name,rating,wins,losses,updated_at")
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    console.warn("fetchProfile failed (run supabase/schema.sql?):", error.message);
    return null;
  }
  return (data as Profile | null) ?? null;
}

/** Fetch profiles by id; missing ids (guests / no row yet) are simply absent. */
export async function fetchProfiles(ids: string[]): Promise<Map<string, Profile>> {
  const out = new Map<string, Profile>();
  if (!supabaseClient || ids.length === 0) return out;
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id,display_name,rating,wins,losses,updated_at")
    .in("id", ids);
  if (error) {
    console.warn("fetchProfiles failed:", error.message);
    return out;
  }
  for (const row of (data ?? []) as Profile[]) out.set(row.id, row);
  return out;
}

/** Return the signed-in user's profile, creating the row on first login. */
export async function ensureProfile(user: { id: string; email?: string; user_metadata?: Record<string, unknown> }): Promise<Profile | null> {
  const existing = await fetchProfile(user.id);
  if (existing) return existing;
  if (!supabaseClient) return null;
  const row: Profile = {
    id: user.id,
    display_name: defaultDisplayName(user),
    rating: PROFILE_START_RATING,
    wins: 0,
    losses: 0,
  };
  const { error } = await supabaseClient.from("profiles").upsert(row, { onConflict: "id", ignoreDuplicates: true });
  if (error) {
    console.warn("ensureProfile failed:", error.message);
    return row;
  }
  return (await fetchProfile(user.id)) ?? row;
}

export async function fetchLeaderboard(limit = 100): Promise<Profile[]> {
  if (!supabaseClient) return [];
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id,display_name,rating,wins,losses,updated_at")
    .order("rating", { ascending: false })
    .order("wins", { ascending: false })
    .limit(limit);
  if (error) {
    console.warn("fetchLeaderboard failed:", error.message);
    return [];
  }
  return (data ?? []) as Profile[];
}

export async function signUpWithPassword(email: string, password: string, displayName: string): Promise<{ error: string | null }> {
  if (!supabaseClient) return { error: "Online accounts are not configured (set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)." };
  const emailRedirectTo = typeof window !== "undefined" ? window.location.origin : undefined;
  const { error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo,
      data: { display_name: displayName.trim().slice(0, 24) || undefined },
    },
  });
  return { error: error ? error.message : null };
}

export async function signInWithPassword(email: string, password: string): Promise<{ error: string | null }> {
  if (!supabaseClient) return { error: "Online accounts are not configured (set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)." };
  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  return { error: error ? error.message : null };
}

export async function signInWithGoogle(): Promise<{ error: string | null }> {
  if (!supabaseClient) return { error: "Online accounts are not configured (set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)." };
  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}${window.location.pathname}` },
  });
  return { error: error ? error.message : null };
}

export async function signOut(): Promise<void> {
  if (!supabaseClient) return;
  await supabaseClient.auth.signOut();
}

export type AuthUser = { id: string; email?: string; user_metadata?: Record<string, unknown> } | null;

/** Subscribe to auth state; fires immediately with the current user. Returns unsubscribe. */
export function subscribeAuth(cb: (user: AuthUser) => void): () => void {
  if (!supabaseClient) {
    cb(null);
    return () => undefined;
  }
  let live = true;
  void supabaseClient.auth.getSession().then(({ data }) => {
    if (live) cb((data.session?.user as AuthUser) ?? null);
  });
  const { data: sub } = supabaseClient.auth.onAuthStateChange((_event, session) => {
    cb((session?.user as AuthUser) ?? null);
  });
  return () => {
    live = false;
    sub.subscription.unsubscribe();
  };
}

async function applyRatingChange(
  myId: string,
  delta: number,
  won: boolean,
  lost: boolean,
  displayNameFallback: string,
): Promise<Profile | null> {
  if (!supabaseClient) return null;
  const mine = await fetchProfile(myId);
  const base: Profile = mine ?? {
    id: myId,
    display_name: displayNameFallback,
    rating: PROFILE_START_RATING,
    wins: 0,
    losses: 0,
  };
  const next: Profile = {
    ...base,
    rating: Math.max(100, base.rating + delta),
    wins: base.wins + (won ? 1 : 0),
    losses: base.losses + (lost ? 1 : 0),
  };
  const { error } = await supabaseClient
    .from("profiles")
    .update({ rating: next.rating, wins: next.wins, losses: next.losses, updated_at: new Date().toISOString() })
    .eq("id", myId);
  if (error) {
    console.warn("profile rating update failed:", error.message);
    return base;
  }
  return next;
}

/** After a 1v1 match-end: Elo vs the opponent's profile rating (1000 if they have no row). */
export async function recordLive1v1Result(args: {
  myId: string;
  oppId: string | null;
  myName: string;
  oppName: string;
  outcome: "win" | "loss" | "draw";
}): Promise<Profile | null> {
  if (!supabaseClient) return null;
  const oppRating = args.oppId
    ? ((await fetchProfile(args.oppId))?.rating ?? PROFILE_START_RATING)
    : PROFILE_START_RATING;
  const mine = await fetchProfile(args.myId);
  const myRating = mine?.rating ?? PROFILE_START_RATING;
  const score = args.outcome === "win" ? 1 : args.outcome === "loss" ? 0 : 0.5;
  const updated = await applyRatingChange(
    args.myId,
    eloDelta(myRating, oppRating, score),
    args.outcome === "win",
    args.outcome === "loss",
    args.myName,
  );
  void supabaseClient
    .from("matches")
    .insert({
      player_name: args.myName,
      opponent_name: args.oppName,
      opponent_owner: args.oppId,
      player_id: args.myId,
      opponent_id: args.oppId,
      result: args.outcome === "draw" ? "loss" : args.outcome,
      mode: "live1v1",
    })
    .then(() => undefined);
  return updated;
}

/** After an arena match-end: placement-scored Elo vs the other participants' average rating. */
export async function recordArenaResult(args: {
  myId: string;
  myName: string;
  participants: Array<{ id: string; place: number | undefined }>;
}): Promise<Profile | null> {
  if (!supabaseClient) return null;
  const mineRow = args.participants.find((p) => p.id === args.myId);
  if (!mineRow) return null;
  const profiles = await fetchProfiles(args.participants.map((p) => p.id));
  const myRating = profiles.get(args.myId)?.rating ?? PROFILE_START_RATING;
  const oppRatings = args.participants
    .filter((p) => p.id !== args.myId)
    .map((p) => profiles.get(p.id)?.rating ?? PROFILE_START_RATING);
  const avgOpp = oppRatings.length ? oppRatings.reduce((a, b) => a + b, 0) / oppRatings.length : PROFILE_START_RATING;
  const place = mineRow.place ?? args.participants.length;
  const isWin = place === 1;
  return applyRatingChange(
    args.myId,
    arenaDelta(myRating, avgOpp, place, args.participants.length),
    isWin,
    !isWin,
    args.myName,
  );
}

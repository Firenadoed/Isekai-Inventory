// Ghost builds: localStorage + optional Supabase (Postgres) backend.
//
// Async ghost multiplayer flow:
//   1. Save my current backpack layout as a "ghost" build.
//   2. Fetch a random opponent ghost (Supabase if configured, else local seeds/saves).
//   3. Battle it locally with the symmetrical engine; report the result.
//
// Supabase is enabled by setting VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
// (see .env.example and supabase/schema.sql). Without them the game is fully
// offline-playable. The anon key is safe in browser code; never ship service_role.
import { sanitizeLayout, combatantFromPlaced, playerMaxHpForRound } from "./items.ts";
import { SUPABASE_URL, SUPABASE_ANON_KEY, supabaseConfigured } from "./supabaseClient.ts";

export { SUPABASE_URL, SUPABASE_ANON_KEY, supabaseConfigured };

const LOCAL_KEY = "backpack-wars:ghosts:v1";
const OWNER_KEY = "backpack-wars:owner-id:v1";
export const MAX_GHOSTS_PER_ROUND = 20;

export function ownerId() {
  let id = localStorage.getItem(OWNER_KEY);
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : "owner-" + Math.random().toString(36).slice(2));
    localStorage.setItem(OWNER_KEY, id);
  }
  return id;
}

export interface GhostBuild {
  ownerId?: string;
  ownerName: string;
  round: number;
  rating: number;
  layout: any[];
  savedAt?: number;
}
interface SupabaseOptions {
  method?: string;
  body?: string;
  headers?: Record<string, string>;
}
function supabaseFetch(path: string, options: SupabaseOptions = {}): Promise<Response> {
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(options.headers || {}),
    },
  });
}

// ---------- Seeded local ghosts (always available, no backend needed) ----------
const p = (defId: string, x: number, y: number, rot = 0): { defId: string; x: number; y: number; rot: number } => ({ defId, x, y, rot });
const SEEDED_BUILDS = [
  {
    ownerName: "Goblin King ", round: 3, rating: 1080,
    layout: [
      p("sword", 0, 0), p("banana", 1, 0), p("dagger", 1, 1),
      p("shield", 2, 0), p("whetstone", 0, 2), p("carrot", 3, 2), p("potion", 2, 2),
    ],
  },
  {
    ownerName: "Axel the Axe ", round: 4, rating: 1150,
    layout: [
      p("axe", 0, 0), p("ruby", 2, 0), p("bow", 3, 0),
      p("dagger", 2, 2), p("potion", 5, 0), p("carrot", 3, 2),
    ],
  },
  {
    ownerName: "Glass Cannon", round: 5, rating: 1210,
    layout: [
      p("greatsword", 0, 0), p("banana", 1, 0), p("gemshield", 2, 0),
      p("whetstone", 1, 2), p("potion", 5, 3), p("dagger", 4, 0),
    ],
  },
];

function loadLocalGhosts() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}
export function saveLocalGhost(build: GhostBuild): void {
  const all = loadLocalGhosts();
  const oid = build.ownerId || ownerId();
  const r = Math.max(1, build.round | 0);
  const entry: GhostBuild = { ...build, ownerId: oid, round: r, savedAt: Date.now() };
  // Upsert by (ownerId, round) so a player updates their own stage snapshot,
  // then keep at most MAX_GHOSTS_PER_ROUND (20) newest builds per round.
  const sameRound = all.filter((g) => (g.round || 1) === r && (g.ownerId || g.owner_id) !== oid);
  const otherRounds = all.filter((g) => (g.round || 1) !== r);
  const prunedRound = [entry, ...sameRound]
    .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
    .slice(0, MAX_GHOSTS_PER_ROUND);
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify([...prunedRound, ...otherRounds]));
  } catch {
    // Storage quota fallback: trim oldest entries across all rounds.
    try {
      const trimmed = [...prunedRound, ...otherRounds]
        .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
        .slice(0, MAX_GHOSTS_PER_ROUND * 4);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(trimmed));
    } catch { /* ignore storage errors */ }
  }
}

// ---------- Public API ----------
export async function saveGhost(build: GhostBuild): Promise<{ source: string }> {
  // build: { ownerId?, ownerName, round, rating, layout:[{defId,x,y,rot,sockets?}] }
  const oid = build.ownerId || ownerId();
  const r = Math.max(1, build.round | 0);
  const normalized: GhostBuild = { ...build, ownerId: oid, round: r };
  saveLocalGhost(normalized);
  if (!supabaseConfigured) return { source: "local" };
  const payload = JSON.stringify({
    owner_id: oid,
    owner_name: normalized.ownerName,
    round: r,
    rating: normalized.rating,
    layout: normalized.layout,
    updated_at: new Date().toISOString(),
  });
  try {
    // Upsert by (owner_id, round); DB trigger prunes each round to 20 newest builds.
    let res = await supabaseFetch("builds?on_conflict=owner_id,round", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: payload,
    });
    if (!res.ok) {
      // Fallback for databases where the unique index migration hasn't been applied yet.
      res = await supabaseFetch("builds", { method: "POST", body: payload });
    }
    if (!res.ok) throw new Error("Supabase insert failed: " + res.status);
    return { source: "supabase" };
  } catch (err) {
    console.warn("Ghost saved locally only (Supabase unavailable):", err);
    return { source: "local" };
  }
}

/**
 * Automatically snapshots a player's stage build when they enter battle in
 * Start Adventure / Ghost Arena, feeding the rolling 20-player per-round pool.
 */
export async function recordAdventureStageGhost(build: GhostBuild): Promise<void> {
  if (!build.layout || !build.layout.length) return;
  try {
    await saveGhost(build);
  } catch {
    /* non-blocking background snapshot */
  }
}

function toOpponent(row: any, source: string): any {
  const placed = sanitizeLayout(row.layout);
  if (!placed) return null;
  const def = combatantFromPlaced(placed, {
    name: row.ownerName || row.owner_name || "Ghost",
    icon: "GH",
    monogram: "GH",
    asset: "/assets/enemies/ghost.png",
    maxHp: playerMaxHpForRound(row.round || 1),
  });
  return {
    ...def,
    kind: "ghost",
    source,
    buildId: row.id || null,
    ownerId: row.ownerId || row.owner_id || null,
    rating: row.rating ?? 1000,
    round: row.round || 1,
  };
}

function pickFromPool(candidates: any[], mine: string, excludeOwnerIds: string[]): any {
  if (!candidates.length) return null;
  const exclude = new Set(excludeOwnerIds.filter(Boolean));
  const others = candidates.filter((c) => !c.ownerId || c.ownerId !== mine);
  const base = others.length ? others : candidates;
  const fresh = base.filter((c) => !c.ownerId || !exclude.has(c.ownerId));
  const finalPool = fresh.length ? fresh : base;
  return finalPool[Math.floor(Math.random() * finalPool.length)] ?? null;
}

export async function fetchRandomGhost(
  targetRound?: number,
  opts: { excludeOwnerIds?: string[]; myOwnerId?: string | null } = {},
) {
  const r = targetRound != null ? Math.max(1, targetRound | 0) : null;
  const mine = opts.myOwnerId || ownerId();
  const exclude = opts.excludeOwnerIds || [];

  if (supabaseConfigured) {
    const queries = r != null
      ? [
        `builds?select=*&round=eq.${r}&order=updated_at.desc&limit=${MAX_GHOSTS_PER_ROUND}`,
        `builds?select=*&round=gte.${Math.max(1, r - 1)}&round=lte.${r + 1}&order=updated_at.desc&limit=${MAX_GHOSTS_PER_ROUND}`,
        `builds?select=*&order=updated_at.desc&limit=${MAX_GHOSTS_PER_ROUND}`,
      ]
      : [`builds?select=*&order=updated_at.desc&limit=${MAX_GHOSTS_PER_ROUND}`];
    for (const q of queries) {
      try {
        const res = await supabaseFetch(q);
        if (!res.ok) continue;
        const rows = (await res.json()) as any[];
        const opponents = rows.map((row) => toOpponent(row, "supabase")).filter(Boolean);
        const picked = pickFromPool(opponents, mine, exclude);
        if (picked) return picked;
      } catch (err) {
        console.warn("Could not fetch Supabase ghosts, falling back to local:", err);
        break;
      }
    }
  }

  const allLocal = [
    ...loadLocalGhosts().map((b) => toOpponent(b, "local")),
    ...SEEDED_BUILDS.map((b) => toOpponent(b, "seed")),
  ].filter(Boolean);

  if (r != null) {
    const exact = allLocal.filter((g) => g.round === r);
    const exactPick = pickFromPool(exact, mine, exclude);
    if (exactPick) return exactPick;
    const nearby = allLocal.filter((g) => Math.abs((g.round || 1) - r) <= 1);
    const nearbyPick = pickFromPool(nearby, mine, exclude);
    if (nearbyPick) return nearbyPick;
  }
  return pickFromPool(allLocal, mine, exclude);
}

export async function saveMatchResult({ playerName, opponent, result, mode }: { playerName: string; opponent: any; result: string; mode: string }): Promise<void> {
  const local = { playerName, opponentName: opponent?.name, result, mode, at: Date.now() };
  try {
    const raw = JSON.parse(localStorage.getItem("backpack-wars:matches:v1") || "[]");
    raw.unshift(local);
    localStorage.setItem("backpack-wars:matches:v1", JSON.stringify(raw.slice(0, 50)));
  } catch { /* storage unavailable — ignore */ }

  if (supabaseConfigured && mode === "ghost") {
    try {
      await supabaseFetch("matches", {
        method: "POST",
        body: JSON.stringify({
          player_name: playerName,
          opponent_name: opponent?.name || null,
          opponent_owner: opponent?.ownerId || null,
          build_id: opponent?.buildId || null,
          result,
          mode,
        }),
      });
    } catch (err) {
      console.warn("Match result not saved to Supabase:", err);
    }
  }
}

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
import { sanitizeLayout, combatantFromPlaced, PLAYER_MAX_HP } from "./items.ts";

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const LOCAL_KEY = "backpack-wars:ghosts:v1";
const OWNER_KEY = "backpack-wars:owner-id:v1";

export function ownerId() {
  let id = localStorage.getItem(OWNER_KEY);
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : "owner-" + Math.random().toString(36).slice(2));
    localStorage.setItem(OWNER_KEY, id);
  }
  return id;
}

export interface GhostBuild {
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
  all.unshift({ ...build, savedAt: Date.now() });
  localStorage.setItem(LOCAL_KEY, JSON.stringify(all.slice(0, 20)));
}

// ---------- Public API ----------
export async function saveGhost(build: GhostBuild): Promise<{ source: string }> {
  // build: { ownerName, round, rating, layout:[{defId,x,y,rot}] }
  saveLocalGhost(build);
  if (!supabaseConfigured) return { source: "local" };
  try {
    const res = await supabaseFetch("builds", {
      method: "POST",
      body: JSON.stringify({
        owner_id: ownerId(),
        owner_name: build.ownerName,
        round: build.round,
        rating: build.rating,
        layout: build.layout,
      }),
    });
    if (!res.ok) throw new Error("Supabase insert failed: " + res.status);
    return { source: "supabase" };
  } catch (err) {
    console.warn("Ghost saved locally only (Supabase unavailable):", err);
    return { source: "local" };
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
    maxHp: PLAYER_MAX_HP + Math.round(((row.round || 1) - 1) * 2),
  });
  return { ...def, kind: "ghost", source, ownerId: row.ownerId || row.owner_id || null, rating: row.rating ?? 1000, round: row.round || 1 };
}

export async function fetchRandomGhost() {
  if (supabaseConfigured) {
    try {
      const res = await supabaseFetch("builds?select=*&order=updated_at.desc&limit=20");
      if (res.ok) {
        const rows = (await res.json()) as any[];
        const mine = ownerId();
        const opponents = rows
          .filter((r) => r.owner_id !== mine)
          .map((r) => toOpponent(r, "supabase"))
          .filter(Boolean);
        if (opponents.length) return opponents[Math.floor(Math.random() * opponents.length)];
      }
    } catch (err) {
      console.warn("Could not fetch Supabase ghosts, falling back to local:", err);
    }
  }
  const pool = [
    ...SEEDED_BUILDS.map((b) => toOpponent(b, "seed")),
    ...loadLocalGhosts().map((b) => toOpponent(b, "local")),
  ].filter(Boolean);
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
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

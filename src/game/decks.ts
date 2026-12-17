// Player decks (Deck Builder): 3 slots the player fills by hand, by loading
// an official recommended preset, or by loading a community-posted build.
// Equipping a deck is a shopping-list/target system only — it never grants
// items. Its sole gameplay effect is the ★ REC signifier on matching shop
// cards during prep, so the player can spot the pieces they're collecting.
import { defById, sanitizeLayout, RECIPES } from "./items.ts";
import type { PlacedItem } from "./items.ts";
import { supabaseClient, supabaseConfigured } from "./supabaseClient.ts";

export interface DeckItem { defId: string; x: number; y: number; rot: number }
export interface DeckSlot { name: string; items: DeckItem[] }
export interface PresetDeck {
  id: string;
  name: string;
  desc: string;
  authorName: string;
  items: DeckItem[];
}
export interface CommunityDeck extends PresetDeck {
  authorId?: string;
  createdAt?: string;
}

const item = (defId: string, x: number, y: number, rot = 0): DeckItem => ({ defId, x, y, rot });

// Centered, zero-overlap, star-synergy-optimized official blueprints on the 9x7 grid.
export const PRESET_DECKS: PresetDeck[] = [
  {
    id: "frostbite-duelist",
    name: "Frostbite Duelist",
    desc: "Ice spear & dragon buffed by central whetstone and crit sapphires behind a shield.",
    authorName: "Official",
    items: [
      item("frostbite", 2, 1), item("dagger", 4, 1), item("shield", 5, 1),
      item("ice-dragon", 2, 2), item("whetstone", 3, 2), item("sword", 4, 2),
      item("sapphire", 3, 3), item("potion", 5, 3), item("sapphire", 4, 4),
    ],
  },
  {
    id: "demolisher",
    name: "Demolisher",
    desc: "Heavy greatswords and battle axe supercharged by ruby, whetstone, and banana.",
    authorName: "Official",
    items: [
      item("greatsword", 1, 1), item("ruby", 3, 1), item("axe", 4, 1),
      item("whetstone", 3, 2), item("potion", 6, 2),
      item("banana", 3, 3), item("molten-greatsword", 4, 3),
      item("club", 1, 4), item("carrot", 3, 4),
    ],
  },
  {
    id: "pyro-pantry",
    name: "Pyro Pantry",
    desc: "Searing Pan and Frying Pan surrounded by fruit platter, banana, carrots, and ruby.",
    authorName: "Official",
    items: [
      item("searing-pan", 2, 1), item("fruitplatter", 4, 1), item("carrot", 6, 1),
      item("banana", 1, 2), item("carrot", 4, 2), item("pan", 5, 2),
      item("shield", 1, 3), item("ruby", 3, 3), item("dagger", 4, 3),
      item("potion", 3, 4),
    ],
  },
  {
    id: "arcane-battery",
    name: "Arcane Battery",
    desc: "Mana engine: spellbook feeding archstaff, wand, and crystals with topaz haste.",
    authorName: "Official",
    items: [
      item("archstaff", 2, 1), item("spellbook", 3, 1), item("wand", 5, 1), item("shield", 6, 1),
      item("crystal", 3, 2), item("lightning-staff", 4, 2),
      item("topaz", 3, 3), item("staff", 4, 3), item("crystal", 5, 3), item("potion", 6, 3),
    ],
  },
];

export const DECK_SLOT_COUNT = 3;
const STORAGE_KEY = "isekai-decks:v1";
const COMMUNITY_LOCAL_KEY = "isekai-community-decks:v1";

export interface DecksState { slots: Array<DeckSlot | null>; equipped: number }

function sanitizedSlot(raw: any): DeckSlot | null {
  if (!raw || typeof raw.name !== "string" || !Array.isArray(raw.items)) return null;
  if (!sanitizeLayout(raw.items)) return null;
  return { name: raw.name, items: raw.items.map((it: any) => ({ defId: it.defId, x: it.x | 0, y: it.y | 0, rot: (it.rot | 0) || 0 })) };
}

export function loadDecks(): DecksState {
  const empty: DecksState = { slots: [null, null, null], equipped: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!raw || !Array.isArray(raw.slots)) return empty;
    const slots = Array.from({ length: DECK_SLOT_COUNT }, (_, i) => sanitizedSlot(raw.slots[i]));
    const equipped = Math.min(DECK_SLOT_COUNT - 1, Math.max(0, raw.equipped | 0));
    return { slots, equipped };
  } catch {
    return empty;
  }
}

export function saveDecks(slots: Array<DeckSlot | null>, equipped: number): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ slots, equipped })); } catch { /* ignore */ }
}

/** Unique defIds in a deck slot (the shop signifier checks membership). */
export function deckDefIds(slot: DeckSlot | null | undefined): Set<string> {
  return new Set((slot?.items ?? []).map((it) => it.defId));
}

/**
 * Shop signifier set for an equipped deck: the deck's own defIds, plus —
 * for every combined (recipe-result) item in the deck that the player
 * doesn't have yet this run — all of that recipe's components (recursively),
 * so the shop recommends the ingredients until the combined item is made.
 */
export function recommendedDefIds(slot: DeckSlot | null | undefined, owned: Iterable<string>): Set<string> {
  const out = deckDefIds(slot);
  const ownedSet = new Set(owned);
  let changed = true;
  while (changed) {
    changed = false;
    for (const r of RECIPES) {
      if (out.has(r.result) && !ownedSet.has(r.result)) {
        for (const c of r.components) {
          if (!out.has(c)) { out.add(c); changed = true; }
        }
      }
    }
  }
  return out;
}

/** Rough total shop value of a deck's items (recipe results count at def price). */
export function deckCost(items: DeckItem[]): number {
  return items.reduce((sum, it) => sum + (defById(it.defId)?.price ?? 0), 0);
}

/** Validate a raw layout the same way ghost/save loading does. */
export function validateDeckItems(items: DeckItem[]): PlacedItem[] | null {
  return sanitizeLayout(items);
}

// ---------- Community Builds (Supabase + localStorage fallback) ----------

function loadLocalCommunityDecks(): CommunityDeck[] {
  try {
    const raw = JSON.parse(localStorage.getItem(COMMUNITY_LOCAL_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    const out: CommunityDeck[] = [];
    for (const row of raw) {
      if (!row || typeof row.name !== "string" || !Array.isArray(row.items)) continue;
      if (!sanitizeLayout(row.items)) continue;
      out.push({
        id: String(row.id || `local-${out.length}`),
        name: row.name.slice(0, 40),
        desc: typeof row.desc === "string" ? row.desc.slice(0, 140) : "",
        authorName: typeof row.authorName === "string" && row.authorName.trim() ? row.authorName.trim().slice(0, 32) : "Wanderer",
        authorId: typeof row.authorId === "string" ? row.authorId : undefined,
        items: row.items.map((it: any) => ({ defId: it.defId, x: it.x | 0, y: it.y | 0, rot: (it.rot | 0) || 0 })),
        createdAt: typeof row.createdAt === "string" ? row.createdAt : undefined,
      });
    }
    return out;
  } catch {
    return [];
  }
}

function saveLocalCommunityDeck(deck: CommunityDeck): void {
  try {
    const existing = loadLocalCommunityDecks().filter((d) => d.id !== deck.id);
    localStorage.setItem(COMMUNITY_LOCAL_KEY, JSON.stringify([deck, ...existing].slice(0, 24)));
  } catch { /* ignore */ }
}

export async function fetchCommunityDecks(limit = 24): Promise<CommunityDeck[]> {
  const local = loadLocalCommunityDecks();
  if (!supabaseConfigured || !supabaseClient) return local;
  try {
    const { data, error } = await supabaseClient
      .from("community_decks")
      .select("id,author_id,author_name,name,description,items,created_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error || !Array.isArray(data)) return local;
    const remote: CommunityDeck[] = [];
    for (const row of data) {
      if (!row || typeof row.name !== "string" || !Array.isArray(row.items)) continue;
      if (!sanitizeLayout(row.items)) continue;
      remote.push({
        id: String(row.id),
        name: row.name.slice(0, 40),
        desc: typeof row.description === "string" ? row.description.slice(0, 140) : "",
        authorName: typeof row.author_name === "string" && row.author_name.trim() ? row.author_name.trim().slice(0, 32) : "Wanderer",
        authorId: typeof row.author_id === "string" ? row.author_id : undefined,
        items: (row.items as any[]).map((it) => ({ defId: it.defId, x: it.x | 0, y: it.y | 0, rot: (it.rot | 0) || 0 })),
        createdAt: typeof row.created_at === "string" ? row.created_at : undefined,
      });
    }
    return remote;
  } catch {
    return local;
  }
}

export async function postCommunityDeck(args: {
  authorId: string;
  authorName: string;
  name: string;
  desc?: string;
  items: DeckItem[];
}): Promise<{ ok: boolean; deck?: CommunityDeck; error?: string; source: "supabase" | "local" }> {
  const cleanName = args.name.trim().slice(0, 40);
  const cleanAuthor = (args.authorName.trim() || "Wanderer").slice(0, 32);
  const cleanDesc = (args.desc || "").trim().slice(0, 140);
  if (!cleanName) return { ok: false, error: "Give your build a name before posting.", source: "local" };
  if (!args.items.length) return { ok: false, error: "Place at least 1 item before posting.", source: "local" };
  if (!sanitizeLayout(args.items)) return { ok: false, error: "Build layout has overlapping or out-of-bounds items.", source: "local" };
  const cleanItems = args.items.map((it) => ({ defId: it.defId, x: it.x | 0, y: it.y | 0, rot: (it.rot | 0) || 0 }));

  if (supabaseConfigured && supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from("community_decks")
        .insert({
          author_id: args.authorId,
          author_name: cleanAuthor,
          name: cleanName,
          description: cleanDesc,
          items: cleanItems,
        })
        .select("id,author_id,author_name,name,description,items,created_at")
        .single();
      if (!error && data) {
        const posted: CommunityDeck = {
          id: String(data.id),
          name: cleanName,
          desc: cleanDesc,
          authorName: cleanAuthor,
          authorId: args.authorId,
          items: cleanItems,
          createdAt: typeof data.created_at === "string" ? data.created_at : new Date().toISOString(),
        };
        saveLocalCommunityDeck(posted);
        return { ok: true, deck: posted, source: "supabase" };
      }
    } catch { /* fall through to local save */ }
  }

  const localDeck: CommunityDeck = {
    id: `local-${Date.now().toString(36)}`,
    name: cleanName,
    desc: cleanDesc,
    authorName: cleanAuthor,
    authorId: args.authorId,
    items: cleanItems,
    createdAt: new Date().toISOString(),
  };
  saveLocalCommunityDeck(localDeck);
  return { ok: true, deck: localDeck, source: "local" };
}

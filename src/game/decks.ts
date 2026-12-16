// Player decks (Build Builder): 3 slots the player fills by hand or by
// loading a recommended preset. Equipping a deck is a shopping-list/target
// system only — it never grants items. Its sole gameplay effect is the
// ★ RECOMMENDED signifier on matching shop cards during prep, so the player
// can spot the pieces they're collecting toward their build.
import { defById, sanitizeLayout, RECIPES } from "./items.ts";
import type { PlacedItem } from "./items.ts";

export interface DeckItem { defId: string; x: number; y: number; rot: number }
export interface DeckSlot { name: string; items: DeckItem[] }
export interface PresetDeck { id: string; name: string; desc: string; items: DeckItem[] }

const item = (defId: string, x: number, y: number, rot = 0): DeckItem => ({ defId, x, y, rot });

export const PRESET_DECKS: PresetDeck[] = [
  {
    id: "frostbite-duelist",
    name: "Frostbite Duelist",
    desc: "Ice spear and crit sapphires behind a tower shield.",
    items: [
      item("frostbite", 0, 0), item("dagger", 2, 0), item("sapphire", 3, 0),
      item("shield", 4, 0), item("whetstone", 0, 1), item("sapphire", 1, 1),
      item("potion", 3, 1), item("ice-dragon", 0, 2), item("sword", 1, 2),
    ],
  },
  {
    id: "demolisher",
    name: "Demolisher",
    desc: "Oversized heavy weapons, ruby heat, banana fuel.",
    items: [
      item("greatsword", 0, 0), item("axe", 1, 0), item("club", 3, 0),
      item("molten-greatsword", 4, 1), item("sword", 3, 1), item("whetstone", 1, 2),
      item("ruby", 2, 2), item("dagger", 0, 3), item("carrot", 1, 3), item("banana", 5, 3),
    ],
  },
  {
    id: "pyro-pantry",
    name: "Pyro Pantry",
    desc: "Searing pans fed by a full fruit board.",
    items: [
      item("searing-pan", 0, 0), item("fruitplatter", 1, 0), item("pan", 3, 0),
      item("carrot", 5, 0), item("banana", 2, 1), item("ruby", 5, 1),
      item("shield", 0, 2), item("dagger", 2, 2), item("potion", 4, 2),
      item("sword", 3, 2), item("sapphire", 5, 2), item("carrot", 4, 3),
    ],
  },
  {
    id: "arcane-battery",
    name: "Arcane Battery",
    desc: "Mana battery: staves, crystals and a spellbook engine.",
    items: [
      item("archstaff", 0, 0), item("wand", 1, 0), item("lightning-staff", 2, 0),
      item("crystal", 3, 0), item("crystal", 4, 0), item("staff", 5, 0),
      item("topaz", 2, 1), item("spellbook", 1, 2), item("shield", 4, 2),
      item("sapphire", 0, 3), item("potion", 1, 3), item("dagger", 3, 3),
    ],
  },
];

export const DECK_SLOT_COUNT = 3;
const STORAGE_KEY = "isekai-decks:v1";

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

// Item definitions and pure backpack-grid helpers (no React, no DOM).
// Placed item shape: { uid, defId, x, y, rot }  (x,y = top-left cell of the
// shape's bounding box) plus optional `sockets: [gemDefId, ...]` (only gem defs
// socketed into this item; absent = none, so old saved ghosts stay valid).

export const COLS = 9;
export const ROWS = 7;
export const PLAYER_MAX_HP = 25;

/** Player max HP by round (rounds 1–18, 25 -> 350, clamped at 350 beyond). */
export const HP_BY_ROUND = [25, 35, 45, 55, 65, 80, 95, 110, 130, 150, 175, 200, 225, 250, 275, 300, 325, 350];
export function playerMaxHpForRound(round = 1): number {
  const r = Math.max(1, Math.floor(round) || 1);
  return HP_BY_ROUND[Math.min(r, HP_BY_ROUND.length) - 1];
}

/** Run lives pool (replaces the old 5 hearts): losing a battle deals
 *  TFT-style player damage to this pool — a round base amount plus a bonus
 *  for how much HP the winner had left (like +1 per surviving unit, adapted
 *  to HP: +1 per 3 HP remaining, capped +10). Light early so an unlucky
 *  start doesn't end the run instantly, heavier late. Winning restores a
 *  little. Game over at 0. */
export const RUN_MAX_HP = 100;
export const RUN_WIN_HEAL = 3;
/** Base stage damage by round (TFT stage table adapted to 18 rounds). */
export function runBaseDamageForRound(round: number): number {
  const r = Math.max(1, Math.round(round) || 1);
  if (r <= 3) return [0, 2, 4, 6][r];
  return Math.min(30, 8 + (r - 4) * 2);
}
/** Total pool damage for a loss: round base + winner's remaining-HP bonus (max +10). */
export function runLossDamage(round: number, winnerRemainingHp: number, winnerMaxHp?: number): number {
  const rem = Math.max(0, winnerRemainingHp);
  const bonus = winnerMaxHp && winnerMaxHp > 0
    ? Math.min(10, Math.round((rem / winnerMaxHp) * 10))
    : Math.min(10, Math.floor(rem / Math.max(3, Math.round(playerMaxHpForRound(round) / 10))));
  return runBaseDamageForRound(round) + bonus;
}
/** Base-only damage (remaining-HP bonus unknown/zero). */
export function runDamageForRound(round: number): number {
  return runBaseDamageForRound(round);
}
export const TICK = 0.1;
// Fullness (food build): one stack per Food-effect firing, capped at 20, and
// each new stack also grants +1 Block (see battle.js incrementFullness).
export const FULLNESS_MAX = 20;

// ---------- Shared types (consumed by battle.ts/ghosts.ts/liveMatch.ts) ----------
export interface TriggerDef {
  trigger: string;
  chance?: number; internalCooldown?: number; interval?: number;
  mana?: number; manaCost?: number; bonusPerMana?: number;
  block?: number; heal?: number; overhealToBlock?: boolean;
  poison?: number; cold?: number; regen?: number; empower?: number; heat?: number;
  luck?: number; vampirism?: number; spikes?: number; damage?: number;
  manaPerAdjacentArcane?: number;
  [key: string]: any;
}
export interface TriggerInstance extends TriggerDef {
  uid: any; defId: string; label: string; icon: string; instanceId?: string;
}
export interface PassiveDef {
  star?: string; affects?: string[]; block?: number; interval?: number; heal?: number;
  atStart?: boolean; regen?: number; damageReduction?: number; critResist?: number; blockChance?: number;
  [key: string]: any;
}
export interface BagEffect {
  damage?: number; crit?: number; accuracy?: number; poison?: number;
  speedPct?: number; staminaDiscount?: number; maxStamina?: number;
  startBlockPerItem?: number; startManaPerItem?: number; regenPerFood?: number;
  shopGoldIfFilled?: number;
}
export interface BuffDef { damage?: number; poison?: number; crit?: number; accuracy?: number; [key: string]: any }
export interface EconomyDef {
  firstBuyFree?: boolean; shopEnteredGold?: number; shopEnteredGems?: number;
  shopRarityUpgrades?: number; tradeChance?: number; starGoldSpeedPct?: boolean;
  [key: string]: any;
}
export interface ItemDef {
  id: string; name: string; icon: string; asset?: string;
  w: number; h: number; price: number; sellValue?: number;
  rarity: string; type: string; tags?: string[];
  star?: string | number[][]; affects?: string[]; desc: string;
  mask?: Array<[number, number]>;
  damage?: number; damageMin?: number; damageMax?: number; accuracy?: number;
  staminaCost?: number; sockets?: number; cooldown?: number; ranged?: boolean;
  gem?: boolean; recipeOnly?: boolean; crit?: number;
  isBag?: boolean; unsellable?: boolean; bagEffect?: BagEffect;
  buff?: BuffDef; passive?: PassiveDef; triggers?: TriggerDef[];
  scaling?: { tag: string; per?: number }; economy?: EconomyDef;
  [key: string]: any;
}
export interface PlacedItem { uid?: any; defId: string; x: number; y: number; rot: number; sockets?: string[] }
export interface StashItem { uid?: any; defId: string; rot: number; sockets?: string[] }
export interface CarriedItem { item: PlacedItem; dx: number; dy: number }
export interface ShopSlot { defId: string; sold: boolean; reserved: boolean; sale: boolean; upgraded?: boolean }
export interface TradeOffer { wantDefId: string; giveDefId: string }
export interface Recipe { result: string; components: string[]; catalysts?: string[]; note?: string }
export interface MonsterEntry {
  id: string; name: string; monogram: string; minRound: number; attack: string;
  asset?: string; archetype?: string; poison?: boolean; pixelArt?: boolean;
  hpMult?: number; dmgBonus?: number; boss?: boolean;
  [key: string]: any;
}
export interface WeaponStats {
  damage: number; damageMin: number; damageMax: number; accuracy: number;
  staminaCost: number; sockets: number; socketedGems: string[]; ranged: boolean;
  cooldown: number; poison: number; coldOnHit: number; crit: number; critChance: number; bonusDmg: number;
}
export interface CombatantDef {
  kind: string; name: string; icon?: string; maxHp: number;
  asset: string | null; monogram: string | null; trait?: string | null;
  weapons: Array<Record<string, any>>; supports: Record<string, any>;
  hasFood?: boolean; triggers?: TriggerInstance[]; placed: PlacedItem[];
  [key: string]: any;
}

// Star patterns: relative cell offsets expanded from EVERY occupied cell of
// the source item. All v1 patterns are symmetric — rotation only rotates the
// footprint mask (see maskOf) — so directional patterns are deferred until a
// facing field exists.
export const STAR_PATTERNS: Record<string, Array<[number, number]>> = {
  plus: [[0, 1], [0, -1], [1, 0], [-1, 0]],
  ring: [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]],
  self: [[0, 0]],
};

// Every def carries tags[], a star pattern name, and affects[] (target
// specifiers a pattern square must contain: a tag, "weapon", a type, a def id,
// or "owner" for the virtual self-aura target). `buff` is applied to valid
// targets in the star pattern; `passive` is a self-aura resolved for the owner
// by resolveSupports(); `triggers` are generic trigger-engine descriptors
// ({trigger, chance?, internalCooldown?, interval?, ...effects}) consumed by
// battle.js. Display names are anime-flavoured; def `id`s are stable (saved
// ghosts key on them, never on `name`). `damage` is kept as the nominal/average
// for legacy display; combat rolls a uniform integer in [damageMin, damageMax]
// then adds adjacency bonusDmg.
//
// New-primitive numbers (Step 3), justified inline:
// - Mana economy is tuned against the 30 HP pool and ~1–2s weapon cooldowns:
//   wand pays +1 mana per hit (0.5s ICD ≈ at most +2/s, realistically <1/s
//   after accuracy/block), crystal +1/3s is the slow reliable baseline, and
//   spellbook +1 per adjacent arcane item /4s rewards clustering arcane items
//   without exploding (2 neighbours = +2/4s). Staff spends 3 mana for
//   2×manaSpent = +6 bonus damage on that attack (a big but gated hit: you
//   must land several hits / wait ~9s of crystal ticks first). Archstaff
//   (recipe) raises the threshold to 4 mana at 3× = +12 — recipe upgrade.
// - Fullness cap 20 with +1 Block per stack above matches the shield's
//   pace (4 Block/2.5s) at best, so food builds ramp into tankiness slowly.
export const ITEM_DEFS: ItemDef[] = [
  { id: "sword",     name: "Wado Ichimonji",        icon: "WI", asset: "/assets/items/sword.png", w: 1, h: 2, price: 4, rarity: "common", type: "weapon",  damage: 2,  damageMin: 1,  damageMax: 3,  accuracy: 90, staminaCost: 1, sockets: 1, cooldown: 1.0, tags: ["weapon", "blade"],            star: "self", affects: [], desc: "1–3 dmg every 1s" },
  { id: "dagger",    name: "Rule Breaker",         icon: "RB", asset: "/assets/items/dagger.png", w: 1, h: 1, price: 3, rarity: "common", type: "weapon",  damage: 3,  damageMin: 2,  damageMax: 3,  accuracy: 95, staminaCost: 1, sockets: 1, cooldown: 0.6, tags: ["weapon", "blade"],            star: "self", affects: [], desc: "2–3 dmg every 0.6s" },
  { id: "spear",     name: "Gae Bolg",  icon: "GB", asset: "/assets/items/spear.png", w: 1, h: 3, price: 5, rarity: "common", type: "weapon",  damage: 6,  damageMin: 4,  damageMax: 7,  accuracy: 85, staminaCost: 2, sockets: 1, ranged: true, cooldown: 1.6, tags: ["weapon", "piercing", "ranged"], star: "self", affects: [], desc: "4–7 dmg every 1.6s" },
  { id: "club",      name: "Mjolnir",       icon: "M", asset: "/assets/items/club.png", w: 2, h: 1, price: 5, rarity: "common", type: "weapon",  damage: 8,  damageMin: 6,  damageMax: 9,  accuracy: 80, staminaCost: 2, sockets: 1, cooldown: 1.7, tags: ["weapon", "heavy", "blunt"],   star: "self", affects: [], desc: "6–9 dmg every 1.7s" },
  { id: "banana",    name: "Golden Banana",       icon: "GB", asset: "/assets/items/banana.png", w: 1, h: 1, price: 3, rarity: "common", type: "support", tags: ["food", "support"],              star: "plus", affects: ["weapon"], buff: { poison: 1 }, desc: "Adjacent weapons inflict 1 Poison per hit" },
  { id: "carrot",    name: "Sweet Mikan Carrot",  icon: "SMC", asset: "/assets/items/carrot.png", w: 1, h: 1, price: 3, rarity: "common", type: "support", tags: ["food", "support"],              star: "self", affects: ["owner"], passive: { star: "self", affects: ["owner"], regen: 1 }, desc: "Regen +1 stack: heal 1 HP every 2s" },
  { id: "bow",       name: "Agni Gandiva", icon: "AG", asset: "/assets/items/bow.png", w: 2, h: 1, price: 6, rarity: "rare",   type: "weapon",  damage: 6,  damageMin: 4,  damageMax: 7,  accuracy: 90, staminaCost: 2, sockets: 1, ranged: true, cooldown: 1.3, tags: ["weapon", "ranged"],           star: "self", affects: [], desc: "4–7 dmg every 1.3s" },
  { id: "axe",       name: "Dragonslayer",         icon: "D", asset: "/assets/items/axe.png", w: 2, h: 2, price: 7, rarity: "rare",   type: "weapon",  damage: 9,  damageMin: 7,  damageMax: 11, accuracy: 85, staminaCost: 2, sockets: 2, cooldown: 1.9, tags: ["weapon", "blade", "heavy"],   star: "self", affects: [], desc: "7–11 dmg every 1.9s" },
  { id: "whetstone", name: "Kami Sharpening Stone", icon: "KSS", asset: "/assets/items/whetstone.png", w: 1, h: 1, price: 3, rarity: "rare",   type: "support", tags: ["tool", "support"],              star: "plus", affects: ["weapon"], buff: { damage: 2 }, desc: "Adjacent weapons deal +2 dmg" },
  { id: "shield",    name: "Aegis Tower Shield",  icon: "ATS", asset: "/assets/items/shield.png", w: 2, h: 2, price: 6, rarity: "rare",   type: "support", tags: ["defence", "support"],           star: "self", affects: ["owner"], passive: { star: "self", affects: ["owner"], block: 4, interval: 2.5, blockChance: 0.3 }, desc: "Gain 4 Block every 2.5s; 30% Block chance" },
  { id: "ruby",      name: "Akuma Ruby",          icon: "AR", asset: "/assets/items/ruby.png", w: 1, h: 1, price: 4, rarity: "rare",   type: "support", tags: ["gem", "support"],               star: "plus", affects: ["weapon"], buff: { damage: 1, crit: 0.2 }, gem: true, desc: "Loose: adjacent weapons +1 dmg, 20% Crit. Socketed in a weapon: host +1 dmg, +20% Crit" },
  { id: "potion",    name: "Moonlight Elixir",    icon: "ME", asset: "/assets/items/potion.png", w: 1, h: 1, price: 4, rarity: "rare",   type: "support", tags: ["consumable", "support", "healing"], star: "self", affects: ["owner"], passive: { star: "self", affects: ["owner"], heal: 8, atStart: true }, desc: "Heal 8 HP at battle start; excess becomes Block" },
  { id: "greatsword",name: "Excalibur",   icon: "E", asset: "/assets/items/greatsword.png", w: 1, h: 3, price: 9, rarity: "epic",   type: "weapon",  damage: 13, damageMin: 10, damageMax: 15, accuracy: 80, staminaCost: 3, sockets: 2, cooldown: 2.2, tags: ["weapon", "blade", "heavy"], star: "self", affects: [], desc: "10–15 dmg every 2.2s" },
  { id: "gemshield", name: "Seirei Gem Aegis",    icon: "SGA", asset: "/assets/items/gemshield.png", w: 2, h: 2, price: 9, rarity: "epic",   type: "support", tags: ["gem", "defence", "support"],    star: "plus", affects: ["weapon"], buff: { damage: 1 }, passive: { star: "self", affects: ["owner"], block: 8, interval: 3, damageReduction: 0.1, critResist: 0.1 }, desc: "Gain 8 Block every 3s; adjacent weapons +1 dmg; +10% Damage Reduction, +10% Crit Resist" },
  // --- Step 3 primitives: mana (wizard), fullness (food), gems -------------
  // Pan: L-mask (2×2 minus one cell). Scaling is the generic "per distinct
  // adjacent item with tag" rule resolved in weaponStats — no pan-specific
  // counting in battle.js.
  { id: "pan",       name: "Moonlit Frying Pan",  icon: "MFP", asset: "/assets/items/pan.png", w: 2, h: 2, mask: [[0, 0], [0, 1], [1, 1]], price: 5, rarity: "common", type: "weapon", damage: 6, damageMin: 5, damageMax: 6, accuracy: 85, staminaCost: 2, sockets: 1, cooldown: 2.2, tags: ["weapon", "blunt"], star: "plus", affects: ["food"], scaling: { tag: "food", per: 1 }, desc: "5–6 dmg; +1 dmg per distinct adjacent Food item" },
  { id: "wand",      name: "Fūin no Tsue",           icon: "FIN", asset: "/assets/items/wand.png", w: 1, h: 2, price: 4, rarity: "common", type: "weapon",  damage: 3,  damageMin: 2,  damageMax: 4,  accuracy: 90, staminaCost: 1, sockets: 1, cooldown: 1.0, tags: ["weapon", "arcane"], star: "self", affects: [], triggers: [{ trigger: "onHit", mana: 1, internalCooldown: 0.5 }], desc: "2–4 dmg every 1s; on hit gain 1 Mana" },
  { id: "staff",     name: "Ruyi Jingu Bang",    icon: "RJB", asset: "/assets/items/staff.png", w: 1, h: 2, price: 6, rarity: "rare",   type: "weapon",  damage: 4,  damageMin: 3,  damageMax: 5,  accuracy: 90, staminaCost: 2, sockets: 1, cooldown: 1.4, tags: ["weapon", "arcane"], star: "self", affects: [], triggers: [{ trigger: "onAttack", manaCost: 3, bonusPerMana: 2, internalCooldown: 1, label: "Mana bolt" }], desc: "3–5 dmg; on attack, spend 3 Mana for +2 dmg per Mana spent" },
  { id: "crystal",   name: "Mana Crystal",        icon: "MC", asset: "/assets/items/crystal.png", w: 1, h: 1, price: 3, rarity: "common", type: "support", tags: ["arcane", "support"], star: "self", affects: ["owner"], triggers: [{ trigger: "onTick", interval: 3, mana: 1, internalCooldown: 3 }], desc: "Self-aura: gain 1 Mana every 3s" },
  { id: "spellbook", name: "Seirei Spellbook",    icon: "SS", asset: "/assets/items/spellbook.png", w: 2, h: 1, price: 5, rarity: "rare",   type: "support", tags: ["arcane", "support"], star: "plus", affects: ["arcane"], triggers: [{ trigger: "onTick", interval: 4, manaPerAdjacentArcane: 1, internalCooldown: 4 }], desc: "Gain 1 Mana per adjacent Arcane item every 4s" },
  { id: "topaz",     name: "Raiden Topaz",        icon: "RT", asset: "/assets/items/topaz.png", w: 1, h: 1, price: 4, rarity: "rare",   type: "support", tags: ["gem", "support"], star: "plus", affects: ["weapon"], buff: { accuracy: 5 }, gem: true, desc: "Loose: adjacent weapons +5% Accuracy. Socketed: host cooldown ×0.85, +5% Accuracy" },
  { id: "sapphire",  name: "Frost Sapphire",      icon: "FS", asset: "/assets/items/sapphire.png", w: 1, h: 1, price: 4, rarity: "rare",   type: "support", tags: ["gem", "support"], star: "plus", affects: ["weapon"], buff: { crit: 0.1 }, gem: true, desc: "Loose: adjacent weapons +10% Crit. Socketed: host applies 1 Cold on hit" },
  // --- Step 4 recipe results (recipeOnly: not drawn in the shop) -----------
  { id: "kusanagi",  name: "Muramasa", icon: "M", asset: "/assets/items/kusanagi.png", w: 2, h: 2, mask: [[0, 1], [0, 0], [1, 0]], price: 9, rarity: "epic", type: "weapon", damage: 8, damageMin: 6, damageMax: 9, accuracy: 95, staminaCost: 1, sockets: 2, cooldown: 1.1, crit: 0.1, recipeOnly: true, tags: ["weapon", "blade"], star: "self", affects: [], desc: "6–9 dmg every 1.1s, +10% Crit (sword + whetstone)" },
  { id: "fruitplatter", name: "Fruit Platter",    icon: "FP", asset: "/assets/items/fruitplatter.png", w: 2, h: 1, price: 6, rarity: "rare",   type: "support", tags: ["food", "support"], star: "plus", affects: ["weapon"], buff: { poison: 1 }, passive: { star: "self", affects: ["owner"], regen: 1 }, recipeOnly: true, desc: "Adjacent weapons poison 1/hit AND owner Regen +1 (banana + carrot)" },
  { id: "akuma-oni-cleaver", name: "Sandai Kitetsu", icon: "SK", asset: "/assets/items/akuma-oni-cleaver.png", w: 2, h: 2, price: 11, rarity: "epic", type: "weapon", damage: 10, damageMin: 8, damageMax: 12, accuracy: 85, staminaCost: 2, sockets: 2, cooldown: 1.9, crit: 0.25, recipeOnly: true, tags: ["weapon", "blade", "heavy", "gem"], star: "self", affects: [], desc: "8–12 dmg every 1.9s, +25% Crit (axe + ruby)" },
  { id: "archstaff", name: "Ryūjin Jakka",           icon: "RJJ", asset: "/assets/items/archstaff.png", w: 1, h: 3, price: 10, rarity: "epic",  type: "weapon",  damage: 5,  damageMin: 4,  damageMax: 6,  accuracy: 92, staminaCost: 2, sockets: 2, cooldown: 1.3, recipeOnly: true, tags: ["weapon", "arcane"], star: "self", affects: [], triggers: [{ trigger: "onAttack", manaCost: 4, bonusPerMana: 3, internalCooldown: 1, label: "Mana bolt" }], desc: "4–6 dmg; on attack spend 4 Mana for +3 dmg per Mana spent (wand + crystal)" },
  { id: "searing-pan", name: "Searing Pan",       icon: "SP", asset: "/assets/items/searing-pan.png", w: 2, h: 2, mask: [[0, 0], [0, 1], [1, 1]], price: 9, rarity: "epic", type: "weapon", damage: 7, damageMin: 6, damageMax: 8, accuracy: 85, staminaCost: 2, sockets: 1, cooldown: 2.2, recipeOnly: true, tags: ["weapon", "blunt", "fire"], star: "plus", affects: ["food"], scaling: { tag: "food", per: 1 }, triggers: [{ trigger: "onHit", poison: 1, internalCooldown: 0.5 }], desc: "6–8 dmg, +1 per adjacent Food; on hit apply 1 Poison (pan + ruby)" },
  // --- Parity expansion: 408 defs merged from the staged items-expansion.js
  // (wiki-parity slice, CONTEXT §8e); recipeOnly flags preserved.
    {"id":"amethyst-whelp","name":"Skiadrum","icon":"S", asset: "/assets/items/amethyst-whelp.png","w":1,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"2-4 dmg every 0.7s, +10% Crit","damage":3,"damageMin":2,"damageMax":4,"accuracy":95,"staminaCost":1,"sockets":1,"cooldown":0.7,"crit":0.1},
    {"id":"armored-courage-puppy","name":"Akamaru","icon":"A", asset: "/assets/items/armored-courage-puppy.png","w":1,"h":2,"price":3,"rarity":"common","type":"weapon","tags":["weapon","heavy","pet"],"star":"self","affects":[],"desc":"7-11 dmg every 2s","damage":9,"damageMin":7,"damageMax":11,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"artifact-stone-cold","name":"Shikon Jewel","icon":"SJ", asset: "/assets/items/artifact-stone-cold.png","w":2,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","ranged"],"star":"self","affects":[],"desc":"3-6 dmg every 1.3s, ranged","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":2,"sockets":1,"cooldown":1.3,"ranged":true},
    {"id":"artifact-stone-death","name":"Soul Gem","icon":"ASD", asset: "/assets/items/artifact-stone-death.png","w":2,"h":2,"price":4,"rarity":"common","type":"weapon","tags":["weapon","arcane"],"star":"self","affects":[],"desc":"2-5 dmg every 1.1s; onHit proc","damage":4,"damageMin":2,"damageMax":5,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"artifact-stone-heat","name":"Philosopher's Stone","icon":"PSS", asset: "/assets/items/artifact-stone-heat.png","w":1,"h":3,"price":3,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"3-6 dmg every 1.2s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"automanaton","name":"Doraemon","icon":"AUT", asset: "/assets/items/automanaton.png","w":1,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","pet"],"star":"self","affects":[],"desc":"3-6 dmg every 1.3s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"belladonna-s-shade","name":"Ashisogi Jizo","icon":"AJ", asset: "/assets/items/belladonna-s-shade.png","w":2,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"4-7 dmg every 1.4s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"belladonna-s-whisper","name":"Suzumushi","icon":"S", asset: "/assets/items/belladonna-s-whisper.png","w":1,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"5-8 dmg every 1.8s; onCrit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}]},
    {"id":"blazing-spear","name":"Gae Dearg","icon":"GD", asset: "/assets/items/blazing-spear.png","w":1,"h":2,"price":9,"rarity":"epic","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"2-7 dmg every 0.7s, +10% Crit","damage":5,"damageMin":2,"damageMax":7,"accuracy":95,"staminaCost":1,"sockets":2,"cooldown":0.7,"crit":0.1},
    {"id":"blood-harvester","name":"Reaper's Death Scythe","icon":"RSD", asset: "/assets/items/blood-harvester.png","w":2,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"7-11 dmg every 2s","recipeOnly":true,"damage":9,"damageMin":7,"damageMax":11,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"bloodthorne","name":"Heilig Pfeil","icon":"TB", asset: "/assets/items/bloodthorne.png","w":2,"h":2,"price":3,"rarity":"common","type":"weapon","tags":["weapon","ranged"],"star":"self","affects":[],"desc":"3-6 dmg every 1.3s, ranged","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":2,"sockets":1,"cooldown":1.3,"ranged":true},
    {"id":"bloody-dagger","name":"Kurikara","icon":"K", asset: "/assets/items/bloody-dagger.png","w":1,"h":3,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","arcane"],"star":"self","affects":[],"desc":"2-5 dmg every 1.1s; onHit proc","damage":4,"damageMin":2,"damageMax":5,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"boomerang","name":"Hiraikotsu","icon":"H","w":1,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"3-6 dmg every 1.2s; onHit proc","asset":"/assets/items/boomerang.png","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"brass-knuckles","name":"Jarngreipr","icon":"J", asset: "/assets/items/brass-knuckles.png","w":2,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"3-6 dmg every 1.3s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"broom","name":"Witch's Broom","icon":"WSB", asset: "/assets/items/broom.png","w":1,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"4-7 dmg every 1.4s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"burning-blade","name":"Engetsu","icon":"E", asset: "/assets/items/burning-blade.png","w":1,"h":2,"price":4,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"5-8 dmg every 1.8s; onCrit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}]},
    {"id":"burning-sword","name":"Tobiume","icon":"T", asset: "/assets/items/burning-sword.png","w":2,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"2-4 dmg every 0.7s, +10% Crit","damage":3,"damageMin":2,"damageMax":4,"accuracy":95,"staminaCost":1,"sockets":1,"cooldown":0.7,"crit":0.1},
    {"id":"burning-torch","name":"Pyrebrand Torch","icon":"PT", asset: "/assets/items/burning-torch.png","w":2,"h":2,"price":9,"rarity":"epic","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"7-14 dmg every 2s","damage":11,"damageMin":7,"damageMax":14,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"busted-blade","name":"Toyako Bokuto","icon":"BB", asset: "/assets/items/busted-blade.png","w":1,"h":3,"price":4,"rarity":"common","type":"weapon","tags":["weapon","ranged"],"star":"self","affects":[],"desc":"3-6 dmg every 1.3s, ranged","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":2,"sockets":1,"cooldown":1.3,"ranged":true},
    {"id":"chain-whip","name":"Jakotsuto","icon":"J", asset: "/assets/items/chain-whip.png","w":1,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","arcane"],"star":"self","affects":[],"desc":"2-5 dmg every 1.1s; onHit proc","damage":4,"damageMin":2,"damageMax":5,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"chainsaw","name":"Mystletainn","icon":"M", asset: "/assets/items/chainsaw.png","w":2,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"3-6 dmg every 1.2s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"claws-of-attack","name":"Goraishi","icon":"G", asset: "/assets/items/claws-of-attack.png","w":1,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"3-6 dmg every 1.3s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"courage-puppy","name":"Ein","icon":"E", asset: "/assets/items/courage-puppy.png","w":1,"h":2,"price":3,"rarity":"common","type":"weapon","tags":["weapon","pet"],"star":"self","affects":[],"desc":"4-7 dmg every 1.4s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"critwood-staff","name":"Critwood Heartstaff","icon":"CH", asset: "/assets/items/critwood-staff.png","w":2,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"5-8 dmg every 1.8s; onCrit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}]},
    {"id":"crossblades","name":"Kanshou and Bakuya","icon":"KAB","w":2,"h":2,"price":4,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"3-5 dmg every 0.7s, +10% Crit","asset":"/assets/items/crossblades.png","damage":4,"damageMin":3,"damageMax":5,"accuracy":95,"staminaCost":1,"sockets":1,"cooldown":0.7,"crit":0.1},
    {"id":"cupcake-staff","name":"Moon Stick","icon":"CS", asset: "/assets/items/cupcake-staff.png","w":1,"h":3,"price":3,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"9-13 dmg every 2s","damage":11,"damageMin":9,"damageMax":13,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"cupdrake","name":"Meringue Wyrm","icon":"CUP", asset: "/assets/items/cupdrake.png","w":1,"h":1,"price":9,"rarity":"epic","type":"weapon","tags":["weapon","ranged","pet"],"star":"self","affects":[],"desc":"4-10 dmg every 1.3s, ranged","damage":7,"damageMin":4,"damageMax":10,"accuracy":90,"staminaCost":2,"sockets":2,"cooldown":1.3,"ranged":true},
    {"id":"cursed-dagger","name":"Nidai Kitetsu","icon":"NK", asset: "/assets/items/cursed-dagger.png","w":2,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","arcane"],"star":"self","affects":[],"desc":"3-6 dmg every 1.1s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"daggerang","name":"Kiba","icon":"DAG", asset: "/assets/items/daggerang.png","w":1,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"4-7 dmg every 1.2s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"dancing-dragon","name":"Shenron","icon":"DD", asset: "/assets/items/dancing-dragon.png","w":1,"h":2,"price":6,"rarity":"rare","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"4-7 dmg every 1.3s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"darksaber","name":"Elucidator","icon":"E", asset: "/assets/items/darksaber.png","w":2,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"5-8 dmg every 1.4s; onHit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"death-scythe","name":"Soul Scythe","icon":"SS", asset: "/assets/items/death-scythe.png","w":2,"h":2,"price":3,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"7-10 dmg every 1.8s; onCrit proc","damage":9,"damageMin":7,"damageMax":10,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}]},
    {"id":"double-axe","name":"Yamabiko","icon":"Y", asset: "/assets/items/double-axe.png","w":1,"h":3,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"3-5 dmg every 0.7s, +10% Crit","damage":4,"damageMin":3,"damageMax":5,"accuracy":95,"staminaCost":1,"sockets":1,"cooldown":0.7,"crit":0.1},
    {"id":"dragon-knight","name":"Balmung","icon":"B", asset: "/assets/items/dragon-knight.png","w":1,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","heavy","pet"],"star":"self","affects":[],"desc":"9-13 dmg every 2s","damage":11,"damageMin":9,"damageMax":13,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"eggscalibur","name":"Eggscalibur","icon":"EGG", asset: "/assets/items/eggscalibur.png","w":2,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","ranged","food-scaling"],"star":"plus","affects":["food"],"desc":"4-7 dmg every 1.3s, ranged","recipeOnly":true,"damage":6,"damageMin":4,"damageMax":7,"accuracy":90,"staminaCost":2,"sockets":1,"cooldown":1.3,"ranged":true,"scaling":{"tag":"food","per":1}},
    {"id":"emerald-whelp","name":"Zirconis","icon":"Z", asset: "/assets/items/emerald-whelp.png","w":1,"h":1,"price":9,"rarity":"epic","type":"weapon","tags":["weapon","arcane","pet"],"star":"self","affects":[],"desc":"3-9 dmg every 1.1s; onHit proc","damage":6,"damageMin":3,"damageMax":9,"accuracy":92,"staminaCost":1,"sockets":2,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"enraged-phoenix","name":"Phoenix Feather","icon":"PF", asset: "/assets/items/enraged-phoenix.png","w":1,"h":2,"price":4,"rarity":"common","type":"weapon","tags":["weapon","blade","pet"],"star":"self","affects":[],"desc":"4-7 dmg every 1.2s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"falcon-blade","name":"Yubashiri","icon":"Y", asset: "/assets/items/falcon-blade.png","w":2,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"4-7 dmg every 1.3s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"fancy-fencing-rapier","name":"Lambent Light","icon":"LL","w":2,"h":2,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"5-8 dmg every 1.4s; onHit proc","asset":"/assets/items/fancy-fencing-rapier.png","damage":7,"damageMin":5,"damageMax":8,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"flame-whip","name":"Magic Whip","icon":"MW", asset: "/assets/items/flame-whip.png","w":1,"h":3,"price":4,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"7-10 dmg every 1.8s; onCrit proc","damage":9,"damageMin":7,"damageMax":10,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}]},
    {"id":"forest-dragon","name":"Falchion","icon":"F", asset: "/assets/items/forest-dragon.png","w":1,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","blade","pet"],"star":"self","affects":[],"desc":"3-5 dmg every 0.7s, +10% Crit","damage":4,"damageMin":3,"damageMax":5,"accuracy":95,"staminaCost":1,"sockets":1,"cooldown":0.7,"crit":0.1},
    {"id":"forging-hammer","name":"Iron Hammer","icon":"IH", asset: "/assets/items/forging-hammer.png","w":2,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"9-13 dmg every 2s","damage":11,"damageMin":9,"damageMax":13,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"fortuna-s-grace","name":"Sagittarius Golden Bow","icon":"SGB", asset: "/assets/items/fortuna-s-grace.png","w":1,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","ranged"],"star":"self","affects":[],"desc":"4-7 dmg every 1.3s, ranged","damage":6,"damageMin":4,"damageMax":7,"accuracy":90,"staminaCost":2,"sockets":1,"cooldown":1.3,"ranged":true},
    {"id":"fortuna-s-hope","name":"Fortuna's Hope","icon":"FH", asset: "/assets/items/fortuna-s-hope.png","w":1,"h":2,"price":3,"rarity":"common","type":"weapon","tags":["weapon","arcane"],"star":"self","affects":[],"desc":"3-6 dmg every 1.1s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"frostbite","name":"Sode no Shirayuki","icon":"SNS","w":2,"h":1,"price":9,"rarity":"epic","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"4-10 dmg every 1.2s; onHit proc","asset":"/assets/items/frostbite.png","recipeOnly":true,"damage":7,"damageMin":4,"damageMax":10,"accuracy":90,"staminaCost":1,"sockets":2,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"halberd","name":"Fangtian Huaji","icon":"FH","w":2,"h":2,"price":4,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"4-7 dmg every 1.3s; onHit proc","asset":"/assets/items/halberd.png","mask":[[0,1],[0,0],[1,0]],"damage":6,"damageMin":4,"damageMax":7,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"hero-longsword","name":"Caliburn","icon":"C", asset: "/assets/items/hero-longsword.png","w":1,"h":3,"price":3,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"5-8 dmg every 1.4s; onHit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"hero-sword","name":"Durandal","icon":"D", asset: "/assets/items/hero-sword.png","w":1,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"7-10 dmg every 1.8s; onCrit proc","damage":9,"damageMin":7,"damageMax":10,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}]},
    {"id":"holy-spear","name":"Lance of Longinus","icon":"LOL", asset: "/assets/items/holy-spear.png","w":2,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"4-6 dmg every 0.7s, +10% Crit","damage":5,"damageMin":4,"damageMax":6,"accuracy":95,"staminaCost":1,"sockets":1,"cooldown":0.7,"crit":0.1},
    {"id":"hungry-blade","name":"Kubikiribocho","icon":"K", asset: "/assets/items/hungry-blade.png","w":1,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"11-15 dmg every 2s","damage":13,"damageMin":11,"damageMax":15,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"ice-dragon","name":"Weisslogia","icon":"W", asset: "/assets/items/ice-dragon.png","w":1,"h":2,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","ranged","pet"],"star":"self","affects":[],"desc":"5-8 dmg every 1.3s, ranged","damage":7,"damageMin":5,"damageMax":8,"accuracy":90,"staminaCost":2,"sockets":1,"cooldown":1.3,"ranged":true},
    {"id":"impractically-large-bloodthorne","name":"Gram","icon":"G", asset: "/assets/items/impractically-large-bloodthorne.png","w":2,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","arcane"],"star":"self","affects":[],"desc":"4-7 dmg every 1.1s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"impractically-large-greatsword","name":"Zangetsu","icon":"Z", asset: "/assets/items/impractically-large-greatsword.png","w":2,"h":2,"price":3,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"5-8 dmg every 1.2s; onHit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"jynx-staff","name":"Cutie Moon Rod","icon":"JS", asset: "/assets/items/jynx-staff.png","w":1,"h":3,"price":9,"rarity":"epic","type":"weapon","tags":["weapon","pet"],"star":"self","affects":[],"desc":"5-11 dmg every 1.3s; onHit proc","damage":8,"damageMin":5,"damageMax":11,"accuracy":90,"staminaCost":1,"sockets":2,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"lightning-staff","name":"Vajra","icon":"V","w":1,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"6-9 dmg every 1.4s; onHit proc","asset":"/assets/items/lightning-staff.png","damage":8,"damageMin":6,"damageMax":9,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"lightsaber","name":"Beam Saber","icon":"BS", asset: "/assets/items/lightsaber.png","w":2,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"9-12 dmg every 1.8s; onCrit proc","damage":11,"damageMin":9,"damageMax":12,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}]},
    {"id":"magic-torch","name":"Firebrand Torch","icon":"FT", asset: "/assets/items/magic-torch.png","w":1,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"4-6 dmg every 0.7s, +10% Crit","damage":5,"damageMin":4,"damageMax":6,"accuracy":95,"staminaCost":1,"sockets":1,"cooldown":0.7,"crit":0.1},
    {"id":"manathirst","name":"Samehada","icon":"S", asset: "/assets/items/manathirst.png","w":1,"h":2,"price":4,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"11-15 dmg every 2s","damage":13,"damageMin":11,"damageMax":15,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"molten-dagger","name":"Inverted Spear of Heaven","icon":"ISO", asset: "/assets/items/molten-dagger.png","w":2,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","ranged"],"star":"self","affects":[],"desc":"5-8 dmg every 1.3s, ranged","damage":7,"damageMin":5,"damageMax":8,"accuracy":90,"staminaCost":2,"sockets":1,"cooldown":1.3,"ranged":true},
    {"id":"molten-greatsword","name":"Caladbolg II","icon":"CI", asset: "/assets/items/molten-greatsword.png","w":2,"h":2,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","arcane"],"star":"self","affects":[],"desc":"4-7 dmg every 1.1s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"molten-spear","name":"Gae Buidhe","icon":"GB", asset: "/assets/items/molten-spear.png","w":1,"h":3,"price":4,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"5-8 dmg every 1.2s; onHit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"null-blade","name":"Kyoka Suigetsu","icon":"KS", asset: "/assets/items/null-blade.png","w":1,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"5-8 dmg every 1.3s; onHit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"obsidian-dragon","name":"Acnologia","icon":"A", asset: "/assets/items/obsidian-dragon.png","w":2,"h":1,"price":9,"rarity":"epic","type":"weapon","tags":["weapon","pet"],"star":"self","affects":[],"desc":"6-12 dmg every 1.4s; onHit proc","damage":9,"damageMin":6,"damageMax":12,"accuracy":88,"staminaCost":2,"sockets":2,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"pandamonium","name":"Monokuma","icon":"PAN", asset: "/assets/items/pandamonium.png","w":1,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","heavy","food-scaling"],"star":"plus","affects":["food"],"desc":"9-12 dmg every 1.8s; onCrit proc","recipeOnly":true,"damage":11,"damageMin":9,"damageMax":12,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}],"scaling":{"tag":"food","per":1}},
    {"id":"panzer-dragon","name":"Metalicana","icon":"M", asset: "/assets/items/panzer-dragon.png","w":1,"h":2,"price":3,"rarity":"common","type":"weapon","tags":["weapon","blade","pet"],"star":"self","affects":[],"desc":"4-6 dmg every 0.7s, +10% Crit","damage":5,"damageMin":4,"damageMax":6,"accuracy":95,"staminaCost":1,"sockets":1,"cooldown":0.7,"crit":0.1},
    {"id":"phoenix","name":"Suzaku","icon":"PHO", asset: "/assets/items/phoenix.png","w":2,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","heavy","pet"],"star":"self","affects":[],"desc":"11-15 dmg every 2s","damage":13,"damageMin":11,"damageMax":15,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"poison-dagger","name":"Murasame","icon":"M", asset: "/assets/items/poison-dagger.png","w":2,"h":2,"price":4,"rarity":"common","type":"weapon","tags":["weapon","ranged"],"star":"self","affects":[],"desc":"5-8 dmg every 1.3s, ranged","damage":7,"damageMin":5,"damageMax":8,"accuracy":90,"staminaCost":2,"sockets":1,"cooldown":1.3,"ranged":true},
    {"id":"poison-spear","name":"Shinso","icon":"VS", asset: "/assets/items/poison-spear.png","w":1,"h":3,"price":3,"rarity":"common","type":"weapon","tags":["weapon","arcane"],"star":"self","affects":[],"desc":"4-7 dmg every 1.1s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"pop","name":"Pop","icon":"POP", asset: "/assets/items/pop.png","w":1,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","blade","pet"],"star":"self","affects":[],"desc":"5-8 dmg every 1.2s; onHit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"prismatic-sword","name":"Senbonzakura","icon":"S", asset: "/assets/items/prismatic-sword.png","w":2,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"5-8 dmg every 1.3s; onHit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"pumpkin","name":"Jack-o'-Lantern","icon":"JOL", asset: "/assets/items/pumpkin.png","w":1,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"6-9 dmg every 1.4s; onHit proc","damage":8,"damageMin":6,"damageMax":9,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"ripsaw-blade","name":"Serrated Nichirin Blades","icon":"SNB", asset: "/assets/items/ripsaw-blade.png","w":1,"h":2,"price":9,"rarity":"epic","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"9-15 dmg every 1.8s; onCrit proc","damage":12,"damageMin":9,"damageMax":15,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}]},
    {"id":"ruby-chonk","name":"Happy","icon":"H", asset: "/assets/items/ruby-chonk.png","w":2,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","blade","pet"],"star":"self","affects":[],"desc":"2-4 dmg every 0.7s, +10% Crit","damage":3,"damageMin":2,"damageMax":4,"accuracy":95,"staminaCost":1,"sockets":1,"cooldown":0.7,"crit":0.1},
    {"id":"ruby-whelp","name":"Igneel","icon":"I", asset: "/assets/items/ruby-whelp.png","w":2,"h":2,"price":3,"rarity":"common","type":"weapon","tags":["weapon","heavy","pet"],"star":"self","affects":[],"desc":"7-11 dmg every 2s","damage":9,"damageMin":7,"damageMax":11,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"sapphire-whelp","name":"Grandeeney","icon":"G", asset: "/assets/items/sapphire-whelp.png","w":1,"h":3,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","ranged","pet"],"star":"self","affects":[],"desc":"3-6 dmg every 1.3s, ranged","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":2,"sockets":1,"cooldown":1.3,"ranged":true},
    {"id":"scissorswords","name":"Scissor Blade","icon":"SB", asset: "/assets/items/scissorswords.png","w":1,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","arcane"],"star":"self","affects":[],"desc":"2-5 dmg every 1.1s; onHit proc","damage":4,"damageMin":2,"damageMax":5,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"serpent-staff","name":"Uroboros Staff","icon":"US", asset: "/assets/items/serpent-staff.png","w":2,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"3-6 dmg every 1.2s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"shell-totem","name":"Ryugonai Shell Totem","icon":"ST", asset: "/assets/items/shell-totem.png","w":1,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"3-6 dmg every 1.3s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"shortbow","name":"Saigu-Yumi","icon":"SY", asset: "/assets/items/shortbow.png","w":1,"h":2,"price":4,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"4-7 dmg every 1.4s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"shovel","name":"Gravedigger's Shovel","icon":"GSS", asset: "/assets/items/shovel.png","w":2,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"5-8 dmg every 1.8s; onCrit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}]},
    {"id":"snow-stick","name":"Hyorinmaru","icon":"H", asset: "/assets/items/snow-stick.png","w":2,"h":2,"price":9,"rarity":"epic","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"2-7 dmg every 0.7s, +10% Crit","damage":5,"damageMin":2,"damageMax":7,"accuracy":95,"staminaCost":1,"sockets":2,"cooldown":0.7,"crit":0.1},
    {"id":"spectral-dagger","name":"Tensa Zangetsu","icon":"TZ", asset: "/assets/items/spectral-dagger.png","w":1,"h":3,"price":4,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"7-11 dmg every 2s","damage":9,"damageMin":7,"damageMax":11,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"spiked-staff","name":"Shakujo","icon":"S", asset: "/assets/items/spiked-staff.png","w":1,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","ranged"],"star":"self","affects":[],"desc":"3-6 dmg every 1.3s, ranged","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":2,"sockets":1,"cooldown":1.3,"ranged":true},
    {"id":"squirrel-archer","name":"Acorn Marksman","icon":"SA", asset: "/assets/items/squirrel-archer.png","w":2,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","arcane","pet"],"star":"self","affects":[],"desc":"2-5 dmg every 1.1s; onHit proc","damage":4,"damageMin":2,"damageMax":5,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"staff-of-fire","name":"Nintojo","icon":"N", asset: "/assets/items/staff-of-fire.png","w":1,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"3-6 dmg every 1.2s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"staff-of-unhealing","name":"Playful Cloud","icon":"SOU", asset: "/assets/items/staff-of-unhealing.png","w":1,"h":2,"price":3,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"3-6 dmg every 1.3s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"stone","name":"Lonely Boulder","icon":"LB", asset: "/assets/items/stone.png","w":2,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"4-7 dmg every 1.4s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"stone-golem","name":"Ganseki Colossus","icon":"SG", asset: "/assets/items/stone-golem.png","w":2,"h":2,"price":4,"rarity":"common","type":"weapon","tags":["weapon","heavy","pet"],"star":"self","affects":[],"desc":"5-8 dmg every 1.8s; onCrit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}]},
    {"id":"stuff-throwinator","name":"Shibuki","icon":"STU", asset: "/assets/items/stuff-throwinator.png","w":1,"h":3,"price":3,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"2-4 dmg every 0.7s, +10% Crit","damage":3,"damageMin":2,"damageMax":4,"accuracy":95,"staminaCost":1,"sockets":1,"cooldown":0.7,"crit":0.1},
    {"id":"thor-s-hammer","name":"Thor's Hammer","icon":"TH", asset: "/assets/items/thor-s-hammer.png","w":1,"h":1,"price":9,"rarity":"epic","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"7-14 dmg every 2s","damage":11,"damageMin":7,"damageMax":14,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"thorn-whip","name":"Briarlash Whip","icon":"BW", asset: "/assets/items/thorn-whip.png","w":2,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","ranged"],"star":"self","affects":[],"desc":"3-6 dmg every 1.3s, ranged","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":2,"sockets":1,"cooldown":1.3,"ranged":true},
    {"id":"thornbloom","name":"Thornbloom Scepter","icon":"TS", asset: "/assets/items/thornbloom.png","w":1,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","arcane"],"star":"self","affects":[],"desc":"2-5 dmg every 1.1s; onHit proc","damage":4,"damageMin":2,"damageMax":5,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"thunder-drake","name":"Kaminari Ryu","icon":"TD", asset: "/assets/items/thunder-drake.png","w":1,"h":2,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","blade","pet"],"star":"self","affects":[],"desc":"3-6 dmg every 1.2s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"torch","name":"Ember Torch","icon":"ET", asset: "/assets/items/torch.png","w":2,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"3-6 dmg every 1.3s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"tusk-piercer","name":"Tessaiga","icon":"BP", asset: "/assets/items/tusk-piercer.png","w":2,"h":2,"price":3,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"4-7 dmg every 1.4s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"tusk-poker","name":"Tenseiga","icon":"BP", asset: "/assets/items/tusk-poker.png","w":1,"h":3,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"5-8 dmg every 1.8s; onCrit proc","damage":7,"damageMin":5,"damageMax":8,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}]},
    {"id":"very-long-spear","name":"Gungnir","icon":"G", asset: "/assets/items/very-long-spear.png","w":1,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"3-5 dmg every 0.7s, +10% Crit","damage":4,"damageMin":3,"damageMax":5,"accuracy":95,"staminaCost":1,"sockets":1,"cooldown":0.7,"crit":0.1},
    {"id":"villain-sword","name":"Yoru","icon":"Y", asset: "/assets/items/villain-sword.png","w":2,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"9-13 dmg every 2s","damage":11,"damageMin":9,"damageMax":13,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"war-scythe","name":"Kazeshini","icon":"KZ","w":2,"h":2,"price":9,"rarity":"epic","type":"weapon","tags":["weapon","ranged"],"star":"self","affects":[],"desc":"4-10 dmg every 1.3s, ranged","asset":"/assets/items/war-scythe.png","mask":[[0,1],[0,0],[1,0]],"damage":7,"damageMin":4,"damageMax":10,"accuracy":90,"staminaCost":2,"sockets":2,"cooldown":1.3,"ranged":true},
    {"id":"water-elemental","name":"Mizuchi","icon":"WE", asset: "/assets/items/water-elemental.png","w":1,"h":2,"price":4,"rarity":"common","type":"weapon","tags":["weapon","arcane","pet"],"star":"self","affects":[],"desc":"3-6 dmg every 1.1s; onHit proc","damage":5,"damageMin":3,"damageMax":6,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"wrench","name":"Torque Wrench","icon":"TW", asset: "/assets/items/wrench.png","w":2,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"4-7 dmg every 1.2s; onHit proc","damage":6,"damageMin":4,"damageMax":7,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"frozen-buckler","name":"Frozen Buckler","icon":"FB", asset: "/assets/items/frozen-buckler.png","w":2,"h":2,"price":6,"rarity":"rare","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 5 Block every 2.5s","passive":{"star":"self","affects":["owner"],"block":5,"interval":2.5}},
    {"id":"heart-shield","name":"Heart Shield","icon":"HS", asset: "/assets/items/heart-shield.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2}},
    {"id":"hero-shield","name":"Rho Aias","icon":"HS", asset: "/assets/items/hero-shield.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5}},
    {"id":"moon-shield","name":"Moon Shield","icon":"MS", asset: "/assets/items/moon-shield.png","w":2,"h":2,"price":6,"rarity":"rare","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 5 Block every 2.5s, Damage Reduction","passive":{"star":"self","affects":["owner"],"block":5,"interval":2.5,"damageReduction":0.05}},
    {"id":"pine-protector","name":"Pine Protector","icon":"PP", asset: "/assets/items/pine-protector.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2,"critResist":0.1}},
    {"id":"spiked-shield","name":"Spiked Shield","icon":"SS", asset: "/assets/items/spiked-shield.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5}},
    {"id":"spiked-wall","name":"Spiked Wall","icon":"SW", asset: "/assets/items/spiked-wall.png","w":2,"h":2,"price":9,"rarity":"epic","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 8 Block every 3s","passive":{"star":"self","affects":["owner"],"block":8,"interval":3}},
    {"id":"sun-shield","name":"Sun Shield","icon":"SS", asset: "/assets/items/sun-shield.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance, Damage Reduction","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2,"damageReduction":0.05}},
    {"id":"wooden-buckler","name":"Wooden Buckler","icon":"WB","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s","asset":"/assets/items/wooden-buckler.png","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5}},
    {"id":"corrupted-armor","name":"Corrupted Armor","icon":"CA", asset: "/assets/items/corrupted-armor.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 5 Block every 2.5s","passive":{"star":"self","affects":["owner"],"block":5,"interval":2.5,"critResist":0.1}},
    {"id":"dragonscale-armor","name":"Dragonscale Armor","icon":"DA","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance","asset":"/assets/items/dragonscale-armor.png","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2}},
    {"id":"employee-uniform","name":"Employee Uniform","icon":"EU", asset: "/assets/items/employee-uniform.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Damage Reduction","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"damageReduction":0.05}},
    {"id":"holy-armor","name":"Holy Armor","icon":"HA", asset: "/assets/items/holy-armor.png","w":1,"h":2,"price":6,"rarity":"rare","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 5 Block every 2.5s","passive":{"star":"self","affects":["owner"],"block":5,"interval":2.5}},
    {"id":"ice-armor","name":"Ice Armor","icon":"IA", asset: "/assets/items/ice-armor.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2}},
    {"id":"leather-armor","name":"Leather Armor","icon":"LA", asset: "/assets/items/leather-armor.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"critResist":0.1}},
    {"id":"magitecc-armor","name":"Magitecc Armor","icon":"MA", asset: "/assets/items/magitecc-armor.png","w":1,"h":3,"price":9,"rarity":"epic","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 8 Block every 3s, Damage Reduction","passive":{"star":"self","affects":["owner"],"block":8,"interval":3,"damageReduction":0.05}},
    {"id":"mecha-armor","name":"Mecha Armor","icon":"MA", asset: "/assets/items/mecha-armor.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2}},
    {"id":"moon-armor","name":"Moon Armor","icon":"MA", asset: "/assets/items/moon-armor.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5}},
    {"id":"shiny-mantle","name":"Shiny Mantle","icon":"SM","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 5 Block every 2.5s","asset":"/assets/items/shiny-mantle.png","passive":{"star":"self","affects":["owner"],"block":5,"interval":2.5}},
    {"id":"stone-armor","name":"Stone Armor","icon":"SA", asset: "/assets/items/stone-armor.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance, Damage Reduction","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2,"damageReduction":0.05,"critResist":0.1}},
    {"id":"sun-armor","name":"Sun Armor","icon":"SA", asset: "/assets/items/sun-armor.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5}},
    {"id":"vampiric-armor","name":"Vampiric Armor","icon":"VA", asset: "/assets/items/vampiric-armor.png","w":2,"h":2,"price":6,"rarity":"rare","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 5 Block every 2.5s","passive":{"star":"self","affects":["owner"],"block":5,"interval":2.5}},
    {"id":"cap-of-brilliance","name":"Cap of Brilliance","icon":"COB", asset: "/assets/items/cap-of-brilliance.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2}},
    {"id":"cap-of-discomfort","name":"Cap of Discomfort","icon":"COD", asset: "/assets/items/cap-of-discomfort.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Damage Reduction","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"damageReduction":0.05}},
    {"id":"cap-of-resilience","name":"Cap of Resilience","icon":"COR", asset: "/assets/items/cap-of-resilience.png","w":2,"h":1,"price":9,"rarity":"epic","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 8 Block every 3s","passive":{"star":"self","affects":["owner"],"block":8,"interval":3,"critResist":0.1}},
    {"id":"fedora","name":"Fedora","icon":"FED", asset: "/assets/items/fedora.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2}},
    {"id":"glowing-crown","name":"Glowing Crown","icon":"GC", asset: "/assets/items/glowing-crown.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5}},
    {"id":"harold-the-hateful-hat","name":"Harold, the Hateful Hat","icon":"HTH", asset: "/assets/items/harold-the-hateful-hat.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 5 Block every 2.5s, Damage Reduction","passive":{"star":"self","affects":["owner"],"block":5,"interval":2.5,"damageReduction":0.05}},
    {"id":"king-crown","name":"King Crown","icon":"KC", asset: "/assets/items/king-crown.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2}},
    {"id":"mage-hat","name":"Mage Hat","icon":"MH", asset: "/assets/items/mage-hat.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"critResist":0.1}},
    {"id":"stone-helm","name":"Stone Helm","icon":"SH","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 5 Block every 2.5s","asset":"/assets/items/stone-helm.png","passive":{"star":"self","affects":["owner"],"block":5,"interval":2.5}},
    {"id":"dragon-claws","name":"Dragon Claws","icon":"DC", asset: "/assets/items/dragon-claws.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance, Damage Reduction","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2,"damageReduction":0.05}},
    {"id":"gloves-of-haste","name":"Gloves of Haste","icon":"GOH","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s","asset":"/assets/items/gloves-of-haste.png","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5}},
    {"id":"gloves-of-power","name":"Gloves of Power","icon":"GOP", asset: "/assets/items/gloves-of-power.png","w":1,"h":2,"price":9,"rarity":"epic","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 8 Block every 3s","passive":{"star":"self","affects":["owner"],"block":8,"interval":3}},
    {"id":"vampiric-gloves","name":"Vampiric Gloves","icon":"VG","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance","asset":"/assets/items/vampiric-gloves.png","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2,"critResist":0.1}},
    {"id":"arcane-boots","name":"Arcane Boots","icon":"AB", asset: "/assets/items/arcane-boots.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Damage Reduction","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"damageReduction":0.05}},
    {"id":"dragonskin-boots","name":"Dragonskin Boots","icon":"DB","w":1,"h":3,"price":6,"rarity":"rare","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 5 Block every 2.5s","asset":"/assets/items/dragonskin-boots.png","passive":{"star":"self","affects":["owner"],"block":5,"interval":2.5}},
    {"id":"leather-boots","name":"Leather Boots","icon":"LB", asset: "/assets/items/leather-boots.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s, Block chance","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5,"blockChance":0.2}},
    {"id":"stone-shoes","name":"Stone Shoes","icon":"SS", asset: "/assets/items/stone-shoes.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5}},
    {"id":"winged-boots","name":"Winged Boots","icon":"WB", asset: "/assets/items/winged-boots.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 5 Block every 2.5s, Damage Reduction","passive":{"star":"self","affects":["owner"],"block":5,"interval":2.5,"damageReduction":0.05,"critResist":0.1}},
    {"id":"big-bowl-of-treats","name":"Big Bowl of Treats","icon":"BBO", asset: "/assets/items/big-bowl-of-treats.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["food","support"],"star":"self","affects":["owner"],"desc":"Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"blueberries","name":"Midnight Berries","icon":"BLU", asset: "/assets/items/blueberries.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["food","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons inflict 1 Poison per hit","buff":{"poison":1}},
    {"id":"broccoli","name":"Broccoli","icon":"BRO", asset: "/assets/items/broccoli.png","w":2,"h":2,"price":9,"rarity":"epic","type":"support","tags":["food","support"],"star":"self","affects":["owner"],"desc":"Heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"broccotree","name":"Broccotree","icon":"BRO", asset: "/assets/items/broccotree.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["food","support"],"star":"self","affects":["owner"],"desc":"Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"cheese","name":"Cheese","icon":"CHE", asset: "/assets/items/cheese.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["food","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons inflict 1 Poison per hit","buff":{"poison":1}},
    {"id":"chili-pepper","name":"Chili Pepper","icon":"CP", asset: "/assets/items/chili-pepper.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["food","support"],"star":"self","affects":["owner"],"desc":"Heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"cupcake","name":"Moonberry Cupcake","icon":"CUP", asset: "/assets/items/cupcake.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["food","support"],"star":"self","affects":["owner"],"desc":"Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"doom-cap","name":"Doom Cap","icon":"DC", asset: "/assets/items/doom-cap.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["food","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons inflict 1 Poison per hit","buff":{"poison":1}},
    {"id":"fly-agaric","name":"Fly Agaric","icon":"FA", asset: "/assets/items/fly-agaric.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["food","support"],"star":"self","affects":["owner"],"desc":"Heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"garlic","name":"Garlic","icon":"GAR", asset: "/assets/items/garlic.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["food","support"],"star":"self","affects":["owner"],"desc":"Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"gingerbread-jerry","name":"Gingerbread Jerry","icon":"GJ", asset: "/assets/items/gingerbread-jerry.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["food","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons inflict 1 Poison per hit","buff":{"poison":1}},
    {"id":"lantern-berry","name":"Lantern Berry","icon":"LB", asset: "/assets/items/lantern-berry.png","w":1,"h":1,"price":9,"rarity":"epic","type":"support","tags":["food","support"],"star":"self","affects":["owner"],"desc":"Heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"mananana","name":"Mananana","icon":"MAN", asset: "/assets/items/mananana.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["food","support"],"star":"self","affects":["owner"],"desc":"Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"pineapple","name":"Pineapple","icon":"PIN", asset: "/assets/items/pineapple.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["food","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons inflict 1 Poison per hit","buff":{"poison":1}},
    {"id":"slice-of-bread","name":"Slice of Bread","icon":"SOB", asset: "/assets/items/slice-of-bread.png","w":1,"h":2,"price":6,"rarity":"rare","type":"support","tags":["food","support"],"star":"self","affects":["owner"],"desc":"Heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"slice-of-toast","name":"Slice of Toast","icon":"SOT", asset: "/assets/items/slice-of-toast.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["food","support"],"star":"self","affects":["owner"],"desc":"Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"snowcake","name":"Snowcake","icon":"SNO", asset: "/assets/items/snowcake.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["food","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons inflict 1 Poison per hit","buff":{"poison":1}},
    {"id":"demonic-flask","name":"Demonic Flask","icon":"DF", asset: "/assets/items/demonic-flask.png","w":1,"h":3,"price":6,"rarity":"rare","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Heal 10 HP at battle start; excess becomes Block","passive":{"star":"self","affects":["owner"],"heal":10,"atStart":true}},
    {"id":"divine-potion","name":"Divine Potion","icon":"DP", asset: "/assets/items/divine-potion.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Gain Block at battle start","triggers":[{"trigger":"onBattleStart","block":6,"internalCooldown":9999}]},
    {"id":"heroic-potion","name":"Phoenixfire Elixir","icon":"HP", asset: "/assets/items/heroic-potion.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Heal 6 HP at battle start; excess becomes Block","passive":{"star":"self","affects":["owner"],"heal":6,"atStart":true}},
    {"id":"lightning-in-a-bottle","name":"Lightning in a Bottle","icon":"LIA", asset: "/assets/items/lightning-in-a-bottle.png","w":1,"h":1,"price":9,"rarity":"epic","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Gain Block at battle start","triggers":[{"trigger":"onBattleStart","block":10,"internalCooldown":9999}]},
    {"id":"mana-potion","name":"Mana Potion","icon":"MP", asset: "/assets/items/mana-potion.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Heal 6 HP at battle start; excess becomes Block","passive":{"star":"self","affects":["owner"],"heal":6,"atStart":true}},
    {"id":"pestilence-flask","name":"Pestilence Flask","icon":"PF", asset: "/assets/items/pestilence-flask.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Gain Block at battle start","triggers":[{"trigger":"onBattleStart","block":6,"internalCooldown":9999}]},
    {"id":"rainbow-potion","name":"Prismal Elixir","icon":"RP", asset: "/assets/items/rainbow-potion.png","w":2,"h":2,"price":6,"rarity":"rare","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Heal 10 HP at battle start; excess becomes Block","passive":{"star":"self","affects":["owner"],"heal":10,"atStart":true}},
    {"id":"stone-skin-potion","name":"Stone Skin Potion","icon":"SSP", asset: "/assets/items/stone-skin-potion.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Gain Block at battle start","triggers":[{"trigger":"onBattleStart","block":6,"internalCooldown":9999}]},
    {"id":"strong-demonic-flask","name":"Strong Demonic Flask","icon":"SDF", asset: "/assets/items/strong-demonic-flask.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Heal 6 HP at battle start; excess becomes Block","passive":{"star":"self","affects":["owner"],"heal":6,"atStart":true}},
    {"id":"strong-divine-potion","name":"Strong Divine Potion","icon":"SDP", asset: "/assets/items/strong-divine-potion.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Gain Block at battle start","triggers":[{"trigger":"onBattleStart","block":6,"internalCooldown":9999}]},
    {"id":"strong-health-potion","name":"Strong Health Potion","icon":"SHP", asset: "/assets/items/strong-health-potion.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Heal 6 HP at battle start; excess becomes Block","passive":{"star":"self","affects":["owner"],"heal":6,"atStart":true}},
    {"id":"strong-heroic-potion","name":"Strong Heroic Potion","icon":"SHP", asset: "/assets/items/strong-heroic-potion.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Gain Block at battle start","triggers":[{"trigger":"onBattleStart","block":6,"internalCooldown":9999}]},
    {"id":"strong-mana-potion","name":"Archmage Draught","icon":"SMP", asset: "/assets/items/strong-mana-potion.png","w":2,"h":1,"price":9,"rarity":"epic","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Heal 16 HP at battle start; excess becomes Block","passive":{"star":"self","affects":["owner"],"heal":16,"atStart":true}},
    {"id":"strong-pestilence-flask","name":"Strong Pestilence Flask","icon":"SPF", asset: "/assets/items/strong-pestilence-flask.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Gain Block at battle start","triggers":[{"trigger":"onBattleStart","block":6,"internalCooldown":9999}]},
    {"id":"strong-stone-skin-potion","name":"Strong Stone Skin Potion","icon":"SSS", asset: "/assets/items/strong-stone-skin-potion.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Heal 6 HP at battle start; excess becomes Block","passive":{"star":"self","affects":["owner"],"heal":6,"atStart":true}},
    {"id":"strong-vampiric-potion","name":"Strong Vampiric Potion","icon":"SVP", asset: "/assets/items/strong-vampiric-potion.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Gain Block at battle start","triggers":[{"trigger":"onBattleStart","block":6,"internalCooldown":9999}]},
    {"id":"vampiric-potion","name":"Vampiric Potion","icon":"VP", asset: "/assets/items/vampiric-potion.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["consumable","support","healing"],"star":"self","affects":["owner"],"desc":"Heal 6 HP at battle start; excess becomes Block","passive":{"star":"self","affects":["owner"],"heal":6,"atStart":true}},
    {"id":"amethyst","name":"Amethyst","icon":"AME", asset: "/assets/items/amethyst.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["gem","support"],"star":"plus","affects":["weapon"],"desc":"Loose: adjacent weapons gain damage gain Crit (socketed effect pending engine support)","gem":true,"buff":{"damage":1,"crit":0.1}},
    {"id":"badger-rune","name":"Badger Rune","icon":"BR", asset: "/assets/items/badger-rune.png","w":1,"h":2,"price":6,"rarity":"rare","type":"support","tags":["gem","support"],"star":"plus","affects":["weapon"],"desc":"Loose: adjacent weapons gain damage (socketed effect pending engine support)","gem":true,"buff":{"damage":1}},
    {"id":"burning-coal","name":"Burning Coal","icon":"BC", asset: "/assets/items/burning-coal.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["gem","support"],"star":"plus","affects":["weapon"],"desc":"Loose: adjacent weapons gain Crit (socketed effect pending engine support)","gem":true,"buff":{"crit":0.1}},
    {"id":"corrupted-crystal","name":"Corrupted Crystal","icon":"CC", asset: "/assets/items/corrupted-crystal.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["gem","support"],"star":"plus","affects":["weapon"],"desc":"Loose: adjacent weapons gain Accuracy(socketed effect pending engine support)","gem":true,"buff":{"accuracy":5}},
    {"id":"elephant-rune","name":"Elephant Rune","icon":"ER", asset: "/assets/items/elephant-rune.png","w":1,"h":3,"price":9,"rarity":"epic","type":"support","tags":["gem","support"],"star":"plus","affects":["weapon"],"desc":"Loose: adjacent weapons gain damage gain Crit (socketed effect pending engine support)","gem":true,"buff":{"damage":1,"crit":0.1}},
    {"id":"emerald","name":"Emerald","icon":"EME", asset: "/assets/items/emerald.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["gem","support"],"star":"plus","affects":["weapon"],"desc":"Loose: adjacent weapons gain damage (socketed effect pending engine support)","gem":true,"buff":{"damage":1}},
    {"id":"hawk-rune","name":"Hawk Rune","icon":"HR", asset: "/assets/items/hawk-rune.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["gem","support"],"star":"plus","affects":["weapon"],"desc":"Loose: adjacent weapons gain Crit (socketed effect pending engine support)","gem":true,"buff":{"crit":0.1}},
    {"id":"lump-of-coal","name":"Lump of Coal","icon":"LOC", asset: "/assets/items/lump-of-coal.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["gem","support"],"star":"plus","affects":["weapon"],"desc":"Loose: adjacent weapons gain Accuracy(socketed effect pending engine support)","gem":true,"buff":{"accuracy":5}},
    {"id":"tiger-rune","name":"Tiger Rune","icon":"TR", asset: "/assets/items/tiger-rune.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["gem","support"],"star":"plus","affects":["weapon"],"desc":"Loose: adjacent weapons gain damage gain Crit (socketed effect pending engine support)","gem":true,"buff":{"damage":1,"crit":0.1}},
    {"id":"tim","name":"Tim","icon":"TIM", asset: "/assets/items/tim.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["gem","support"],"star":"plus","affects":["weapon"],"desc":"Loose: adjacent weapons gain damage (socketed effect pending engine support)","gem":true,"buff":{"damage":1}},
    {"id":"wisp","name":"Wisp","icon":"WIS", asset: "/assets/items/wisp.png","w":2,"h":2,"price":6,"rarity":"rare","type":"support","tags":["gem","support"],"star":"plus","affects":["weapon"],"desc":"Loose: adjacent weapons gain Crit (socketed effect pending engine support)","gem":true,"buff":{"crit":0.1}},
    {"id":"encyclopspedia-of-darkness","name":"Book of Darkness","icon":"EOD", asset: "/assets/items/encyclopspedia-of-darkness.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 3s while placed","triggers":[{"trigger":"onTick","interval":3,"mana":1,"internalCooldown":3}]},
    {"id":"frieren-s-guide-to-ice","name":"Frieren's Guide to Ice","icon":"FGT", asset: "/assets/items/frieren-s-guide-to-ice.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 5s while placed","triggers":[{"trigger":"onTick","interval":5,"block":3,"internalCooldown":5}]},
    {"id":"magic-for-dummies","name":"Magic For Dummies","icon":"MFD", asset: "/assets/items/magic-for-dummies.png","w":2,"h":1,"price":9,"rarity":"epic","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 3s while placed","triggers":[{"trigger":"onTick","interval":3,"mana":1,"internalCooldown":3}]},
    {"id":"nature-chronicles-trees","name":"Nature Chronicles: Trees","icon":"NCT", asset: "/assets/items/nature-chronicles-trees.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 5s while placed","triggers":[{"trigger":"onTick","interval":5,"block":3,"internalCooldown":5}]},
    {"id":"scripture-of-light","name":"Scripture of Light","icon":"SOL", asset: "/assets/items/scripture-of-light.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 3s while placed","triggers":[{"trigger":"onTick","interval":3,"mana":1,"internalCooldown":3}]},
    {"id":"cold-mirror","name":"Cold Mirror","icon":"CM", asset: "/assets/items/cold-mirror.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 5s while placed","triggers":[{"trigger":"onTick","interval":5,"block":3,"internalCooldown":5}]},
    {"id":"death-lotus","name":"Death Lotus","icon":"DL", asset: "/assets/items/death-lotus.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 3s while placed","triggers":[{"trigger":"onTick","interval":3,"mana":1,"internalCooldown":3}]},
    {"id":"devouring-sphere","name":"Devouring Sphere","icon":"DS", asset: "/assets/items/devouring-sphere.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 5s while placed","triggers":[{"trigger":"onTick","interval":5,"block":3,"internalCooldown":5}]},
    {"id":"ice-flower","name":"Ice Flower","icon":"IF", asset: "/assets/items/ice-flower.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 3s while placed","triggers":[{"trigger":"onTick","interval":3,"mana":1,"internalCooldown":3}]},
    {"id":"spell-scroll-blessing-of-purity","name":"Moon Healing Escalation","icon":"SSB", asset: "/assets/items/spell-scroll-blessing-of-purity.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 5s while placed","triggers":[{"trigger":"onTick","interval":5,"block":3,"internalCooldown":5}]},
    {"id":"spell-scroll-dark-frenzy","name":"Spell Scroll: Dark Frenzy","icon":"SSD", asset: "/assets/items/spell-scroll-dark-frenzy.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 3s while placed","triggers":[{"trigger":"onTick","interval":3,"mana":1,"internalCooldown":3}]},
    {"id":"spell-scroll-frostbolt","name":"Ice-Make: Lance","icon":"SSF", asset: "/assets/items/spell-scroll-frostbolt.png","w":1,"h":2,"price":9,"rarity":"epic","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 5s while placed","triggers":[{"trigger":"onTick","interval":5,"block":3,"internalCooldown":5}]},
    {"id":"spell-scroll-ice-block","name":"Spell Scroll: Ice Block","icon":"SSI", asset: "/assets/items/spell-scroll-ice-block.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 3s while placed","triggers":[{"trigger":"onTick","interval":3,"mana":1,"internalCooldown":3}]},
    {"id":"spell-scroll-regrowth","name":"Spell Scroll: Regrowth","icon":"SSR", asset: "/assets/items/spell-scroll-regrowth.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["arcane","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 5s while placed","triggers":[{"trigger":"onTick","interval":5,"block":3,"internalCooldown":5}]},
    {"id":"black-bishop","name":"Black Bishop","icon":"BB", asset: "/assets/items/black-bishop.png","w":1,"h":3,"price":6,"rarity":"rare","type":"support","tags":["chess","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"black-king","name":"Black King","icon":"BK", asset: "/assets/items/black-king.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["chess","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +5% Accuracy","buff":{"accuracy":5}},
    {"id":"black-knight","name":"Black Knight","icon":"BK", asset: "/assets/items/black-knight.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["chess","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"black-pawn","name":"Black Pawn","icon":"BP", asset: "/assets/items/black-pawn.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["chess","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +5% Accuracy","buff":{"accuracy":5}},
    {"id":"black-queen","name":"Black Queen","icon":"BQ", asset: "/assets/items/black-queen.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["chess","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"black-rook","name":"Black Rook","icon":"BR", asset: "/assets/items/black-rook.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["chess","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +5% Accuracy","buff":{"accuracy":5}},
    {"id":"white-bishop","name":"White Bishop","icon":"WB", asset: "/assets/items/white-bishop.png","w":2,"h":2,"price":9,"rarity":"epic","type":"support","tags":["chess","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"white-king","name":"White King","icon":"WK", asset: "/assets/items/white-king.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["chess","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +5% Accuracy","buff":{"accuracy":5}},
    {"id":"white-knight","name":"White Knight","icon":"WK", asset: "/assets/items/white-knight.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["chess","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"white-pawn","name":"White Pawn","icon":"WP", asset: "/assets/items/white-pawn.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["chess","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +5% Accuracy","buff":{"accuracy":5}},
    {"id":"white-queen","name":"White Queen","icon":"WQ", asset: "/assets/items/white-queen.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["chess","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"white-rook","name":"White Rook","icon":"WR", asset: "/assets/items/white-rook.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["chess","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +5% Accuracy","buff":{"accuracy":5}},
    {"id":"ace-of-spades","name":"Ace of Spades","icon":"AOS", asset: "/assets/items/ace-of-spades.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["card","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"darkest-lotus","name":"Darkest Lotus","icon":"DL", asset: "/assets/items/darkest-lotus.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["card","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +5% Accuracy","buff":{"accuracy":5}},
    {"id":"holo-fire-lizard","name":"Holo Fire Lizard","icon":"HFL", asset: "/assets/items/holo-fire-lizard.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["card","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"jimbo","name":"Jimbo","icon":"JIM", asset: "/assets/items/jimbo.png","w":1,"h":1,"price":9,"rarity":"epic","type":"support","tags":["card","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +5% Accuracy","buff":{"accuracy":5}},
    {"id":"reverse","name":"Reverse!","icon":"REV", asset: "/assets/items/reverse.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["card","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"the-fool","name":"The Fool","icon":"TF", asset: "/assets/items/the-fool.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["card","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +5% Accuracy","buff":{"accuracy":5}},
    {"id":"the-lovers","name":"The Lovers","icon":"TL", asset: "/assets/items/the-lovers.png","w":1,"h":2,"price":6,"rarity":"rare","type":"support","tags":["card","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"white-eyes-blue-dragon","name":"Blue-Eyes White Dragon","icon":"WBD", asset: "/assets/items/white-eyes-blue-dragon.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["card","support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +5% Accuracy","buff":{"accuracy":5}},
    {"id":"bag-of-giving","name":"Doraemon Pocket","icon":"BOG", asset: "/assets/items/bag-of-giving.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"box-of-cogs","name":"Box of Cogs","icon":"BOC", asset: "/assets/items/box-of-cogs.png","w":1,"h":3,"price":6,"rarity":"rare","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"box-of-prosperity","name":"Box of Prosperity","icon":"BOP", asset: "/assets/items/box-of-prosperity.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"duffle-bag","name":"Duffle Bag","icon":"DB", asset: "/assets/items/duffle-bag.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"fanny-pack","name":"Fanny Pack","icon":"FP", asset: "/assets/items/fanny-pack.png","w":1,"h":1,"price":9,"rarity":"epic","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"fire-pit","name":"Fire Pit","icon":"FP", asset: "/assets/items/fire-pit.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"holdall","name":"Holdall","icon":"HOL", asset: "/assets/items/holdall.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"leather-bag","name":"Leather Bag","icon":"LB", asset: "/assets/items/leather-bag.png","w":2,"h":2,"price":6,"rarity":"rare","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"offering-bowl","name":"Offering Bowl","icon":"OB", asset: "/assets/items/offering-bowl.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"port-o-charger","name":"Port-O-Charger","icon":"POR", asset: "/assets/items/port-o-charger.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"potion-belt","name":"Potion Belt","icon":"PB","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","asset":"/assets/items/potion-belt.png","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"protective-purse","name":"Protective Purse","icon":"PP", asset: "/assets/items/protective-purse.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"puzzlebag-of-endurance","name":"Puzzlebag of Endurance","icon":"POE", asset: "/assets/items/puzzlebag-of-endurance.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"puzzlebag-of-energy","name":"Puzzlebag of Energy","icon":"POE", asset: "/assets/items/puzzlebag-of-energy.png","w":2,"h":1,"price":9,"rarity":"epic","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"puzzlebag-of-improvement","name":"Puzzlebag of Improvement","icon":"POI", asset: "/assets/items/puzzlebag-of-improvement.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"puzzlebag-of-love","name":"Puzzlebag of Love","icon":"POL", asset: "/assets/items/puzzlebag-of-love.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"puzzlebag-of-ruin","name":"Puzzlebag of Ruin","icon":"POR", asset: "/assets/items/puzzlebag-of-ruin.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"puzzlebox","name":"Puzzlebox","icon":"PUZ", asset: "/assets/items/puzzlebox.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"ranger-bag","name":"Ranger Bag","icon":"RB", asset: "/assets/items/ranger-bag.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"relic-case","name":"Relic Case","icon":"RC", asset: "/assets/items/relic-case.png","w":1,"h":2,"price":6,"rarity":"rare","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"sack-of-surprises","name":"Sack of Surprises","icon":"SOS", asset: "/assets/items/sack-of-surprises.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"scholar-bag","name":"Scholar Bag","icon":"SB", asset: "/assets/items/scholar-bag.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"sewing-case","name":"Sewing Case","icon":"SC", asset: "/assets/items/sewing-case.png","w":1,"h":3,"price":9,"rarity":"epic","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"stamina-sack","name":"Stamina Sack","icon":"SS", asset: "/assets/items/stamina-sack.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"storage-coffin","name":"Storage Coffin","icon":"SC", asset: "/assets/items/storage-coffin.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"utility-pouch","name":"Utility Pouch","icon":"UP", asset: "/assets/items/utility-pouch.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"vineweave-basket","name":"Vineweave Basket","icon":"VB", asset: "/assets/items/vineweave-basket.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["bag","support"],"star":"plus","affects":["weapon"],"desc":"Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled","buff":{"damage":1},"passive":{"star":"self","affects":["owner"],"blockChance":0.1}},
    {"id":"amethyst-egg","name":"Amethyst Egg","icon":"AE", asset: "/assets/items/amethyst-egg.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"armored-power-puppy","name":"Armored Power Puppy","icon":"APP", asset: "/assets/items/armored-power-puppy.png","w":2,"h":2,"price":6,"rarity":"rare","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"armored-wisdom-puppy","name":"Armored Wisdom Puppy","icon":"AWP", asset: "/assets/items/armored-wisdom-puppy.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"badger-spirit-companion","name":"Badger Spirit Companion","icon":"BSC", asset: "/assets/items/badger-spirit-companion.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"blood-goobert","name":"Blood Goobert","icon":"BG", asset: "/assets/items/blood-goobert.png","w":2,"h":1,"price":9,"rarity":"epic","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"broccoli-goobert","name":"Broccoli Goobert","icon":"BG", asset: "/assets/items/broccoli-goobert.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"carrot-goobert","name":"Carrot Goobert","icon":"CG", asset: "/assets/items/carrot-goobert.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"cat-spirit-companion","name":"Bakeneko Miko","icon":"CSC", asset: "/assets/items/cat-spirit-companion.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"cheese-goobert","name":"Cheese Goobert","icon":"CG", asset: "/assets/items/cheese-goobert.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"chili-goobert","name":"Chili Goobert","icon":"CG", asset: "/assets/items/chili-goobert.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"chtulhu","name":"Cthulhu","icon":"CHT", asset: "/assets/items/chtulhu.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"crow","name":"Midnight Karasu","icon":"CRO", asset: "/assets/items/crow.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"cubert","name":"Cubert","icon":"CUB", asset: "/assets/items/cubert.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"cupcake-goobert","name":"Cupcake Goobert","icon":"CG", asset: "/assets/items/cupcake-goobert.png","w":1,"h":2,"price":9,"rarity":"epic","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"emerald-egg","name":"Emerald Egg","icon":"EE", asset: "/assets/items/emerald-egg.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"frog-prince","name":"Frog Prince","icon":"FP", asset: "/assets/items/frog-prince.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"goobert","name":"Rimuru Tempest","icon":"GOO", asset: "/assets/items/goobert.png","w":1,"h":3,"price":6,"rarity":"rare","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"goobling","name":"Goobling","icon":"GOO", asset: "/assets/items/goobling.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"hedgehog","name":"Hedgehog","icon":"HED", asset: "/assets/items/hedgehog.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"hyper-hedgehog","name":"Hyper Hedgehog","icon":"HH", asset: "/assets/items/hyper-hedgehog.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"jynx-torquilla","name":"Jynx torquilla","icon":"JT", asset: "/assets/items/jynx-torquilla.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"king-goobert","name":"King Slime","icon":"KG", asset: "/assets/items/king-goobert.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"light-goobert","name":"Light Goobert","icon":"LG", asset: "/assets/items/light-goobert.png","w":2,"h":2,"price":9,"rarity":"epic","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"mecha-bat","name":"Mecha Bat","icon":"MB", asset: "/assets/items/mecha-bat.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"mercury-elemental","name":"Mercury Elemental","icon":"ME", asset: "/assets/items/mercury-elemental.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"owl-spirit-companion","name":"Mori no Fukuro","icon":"OSC", asset: "/assets/items/owl-spirit-companion.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"paradise-birb","name":"Paradise Birb","icon":"PB", asset: "/assets/items/paradise-birb.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"poison-goobert","name":"Poison Goobert","icon":"PG", asset: "/assets/items/poison-goobert.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"power-puppy","name":"Power Puppy","icon":"PP", asset: "/assets/items/power-puppy.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"rainbow-goobert-deathslushy-mansquisher","name":"Rainbow Goobert Deathslushy Mansquisher","icon":"RGD", asset: "/assets/items/rainbow-goobert-deathslushy-mansquisher.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"rainbow-goobert-epicglob-uberviscous","name":"Rainbow Goobert Epicglob Uberviscous","icon":"RGE", asset: "/assets/items/rainbow-goobert-epicglob-uberviscous.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"rainbow-goobert-fluffyloaf-prismacrust","name":"Rainbow Goobert Fluffyloaf Prismacrust","icon":"RGF", asset: "/assets/items/rainbow-goobert-fluffyloaf-prismacrust.png","w":1,"h":1,"price":9,"rarity":"epic","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"rainbow-goobert-gigabrocolomega","name":"Rainbow Goobert Gigabrocolomega","icon":"RGG", asset: "/assets/items/rainbow-goobert-gigabrocolomega.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"rainbow-goobert-megasludge-alphapuddle","name":"Rainbow Goobert Megasludge Alphapuddle","icon":"RGM", asset: "/assets/items/rainbow-goobert-megasludge-alphapuddle.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"rainbow-goobert-omegaooze-primeslime","name":"Rainbow Goobert Omegaooze Primeslime","icon":"RGO", asset: "/assets/items/rainbow-goobert-omegaooze-primeslime.png","w":1,"h":2,"price":6,"rarity":"rare","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"rainbow-goobert-omnicolor-sugargoo","name":"Rainbow Goobert Omnicolor Sugargoo","icon":"RGO", asset: "/assets/items/rainbow-goobert-omnicolor-sugargoo.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"rat","name":"Nezumi","icon":"RAT", asset: "/assets/items/rat.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"rat-chef","name":"Rat Chef","icon":"RC", asset: "/assets/items/rat-chef.png","w":1,"h":3,"price":6,"rarity":"rare","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"ruby-egg","name":"Ruby Egg","icon":"RE", asset: "/assets/items/ruby-egg.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"sapphire-egg","name":"Sapphire Egg","icon":"SE", asset: "/assets/items/sapphire-egg.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"shelly","name":"Shelly","icon":"SHE", asset: "/assets/items/shelly.png","w":1,"h":1,"price":9,"rarity":"epic","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"shovel-b01-3000","name":"Shovel-B01 3000","icon":"SHO", asset: "/assets/items/shovel-b01-3000.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"sloth","name":"Kuuya the Sloth","icon":"SLO", asset: "/assets/items/sloth.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"snake","name":"Hebiko","icon":"SNA", asset: "/assets/items/snake.png","w":2,"h":2,"price":6,"rarity":"rare","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"snowmaster","name":"Yukihime Cub","icon":"SNO", asset: "/assets/items/snowmaster.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"squirrel","name":"Risuko","icon":"SQU", asset: "/assets/items/squirrel.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"steel-goobert","name":"Steel Goobert","icon":"SG", asset: "/assets/items/steel-goobert.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"toad","name":"Gamabunta","icon":"TOA", asset: "/assets/items/toad.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"toast-goobert","name":"Toast Goobert","icon":"TG", asset: "/assets/items/toast-goobert.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"turbo-shelly","name":"Turbo-Shelly","icon":"TUR", asset: "/assets/items/turbo-shelly.png","w":2,"h":1,"price":9,"rarity":"epic","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"turtle","name":"Kame-kichi","icon":"TUR", asset: "/assets/items/turtle.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"unsettling-presence","name":"Unsettling Presence","icon":"UP", asset: "/assets/items/unsettling-presence.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["pet","support"],"star":"plus","affects":["weapon"],"desc":"Pet companion: adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"wisdom-puppy","name":"Wisdom Puppy","icon":"WP", asset: "/assets/items/wisdom-puppy.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: heal 2 HP every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"heal":2,"internalCooldown":4}]},
    {"id":"wolpertinger","name":"Wolpertinger","icon":"WOL", asset: "/assets/items/wolpertinger.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["pet","support"],"star":"self","affects":["owner"],"desc":"Pet companion: Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"acorn-collar","name":"Acorn Collar","icon":"AC", asset: "/assets/items/acorn-collar.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"amulet-of-alchemy","name":"Amulet of Alchemy","icon":"AOA", asset: "/assets/items/amulet-of-alchemy.png","w":1,"h":2,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"amulet-of-darkness","name":"Amulet of Darkness","icon":"AOD", asset: "/assets/items/amulet-of-darkness.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"amulet-of-energy","name":"Amulet of Energy","icon":"AOE", asset: "/assets/items/amulet-of-energy.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"amulet-of-feasting","name":"Amulet of Feasting","icon":"AOF", asset: "/assets/items/amulet-of-feasting.png","w":1,"h":3,"price":9,"rarity":"epic","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"amulet-of-fortune","name":"Amulet of Fortune","icon":"AOF", asset: "/assets/items/amulet-of-fortune.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"amulet-of-life","name":"Amulet of Life","icon":"AOL","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","asset":"/assets/items/amulet-of-life.png","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"amulet-of-light","name":"Amulet of Light","icon":"AOL", asset: "/assets/items/amulet-of-light.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"amulet-of-steel","name":"Amulet of Steel","icon":"AOS", asset: "/assets/items/amulet-of-steel.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"amulet-of-the-wild","name":"Amulet of the Wild","icon":"AOT", asset: "/assets/items/amulet-of-the-wild.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"angel-crystal","name":"Angel Crystal","icon":"AC", asset: "/assets/items/angel-crystal.png","w":2,"h":2,"price":6,"rarity":"rare","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"anvil","name":"Anvil","icon":"ANV", asset: "/assets/items/anvil.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"bag-of-stones","name":"Bag of Stones","icon":"BOS", asset: "/assets/items/bag-of-stones.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"battery","name":"Battery","icon":"BAT", asset: "/assets/items/battery.png","w":2,"h":1,"price":9,"rarity":"epic","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"bismuth-cube","name":"Bismuth Cube","icon":"BC", asset: "/assets/items/bismuth-cube.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"blood-amulet","name":"Blood Amulet","icon":"BA", asset: "/assets/items/blood-amulet.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"blue-sage-collar","name":"Blue Sage Collar","icon":"BSC", asset: "/assets/items/blue-sage-collar.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"boiling-pot","name":"Boiling Pot","icon":"BP", asset: "/assets/items/boiling-pot.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"book-of-ice","name":"Book of Ice","icon":"BOI", asset: "/assets/items/book-of-ice.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"box-of-riches","name":"Box of Riches","icon":"BOR", asset: "/assets/items/box-of-riches.png","w":1,"h":1,"price":5,"rarity":"rare","type":"support","tags":["support","gold"],"star":"self","affects":[],"desc":"While placed: generate a random gem to your stash when you enter the shop (adapted wiki Box of Riches)","economy":{"shopEnteredGems":1}},
    {"id":"bunch-of-coins","name":"Bunch of Coins","icon":"BOC", asset: "/assets/items/bunch-of-coins.png","w":2,"h":1,"price":9,"rarity":"common","type":"support","tags":["support","gold"],"star":"self","affects":[],"desc":"No battle effect. Sells for a flat 5 gold (wiki Bunch of Coins)","sellValue":5},
    {"id":"burning-banner","name":"Burning Banner","icon":"BB", asset: "/assets/items/burning-banner.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"cauldron","name":"Cauldron","icon":"CAU", asset: "/assets/items/cauldron.png","w":1,"h":2,"price":9,"rarity":"epic","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"charge-splitter","name":"Charge Splitter","icon":"CS", asset: "/assets/items/charge-splitter.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"chess-board","name":"Chess Board","icon":"CB", asset: "/assets/items/chess-board.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"chromium-cube","name":"Chromium Cube","icon":"CC", asset: "/assets/items/chromium-cube.png","w":1,"h":3,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"cog","name":"Cog","icon":"COG", asset: "/assets/items/cog.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"cog-badge","name":"Cog Badge","icon":"CB", asset: "/assets/items/cog-badge.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"coil","name":"Coil","icon":"COI", asset: "/assets/items/coil.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"con-trap-tron","name":"Con-Trap-Tron","icon":"CON", asset: "/assets/items/con-trap-tron.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"customer-card","name":"Customer Card","icon":"CC", asset: "/assets/items/customer-card.png","w":2,"h":1,"price":4,"rarity":"rare","type":"support","tags":["support","gold"],"star":"self","affects":["owner"],"desc":"While placed: your first purchase each round is free (adaptation; wiki rarity-up/trade effect deferred, no trade system)","economy":{"firstBuyFree":true}},
    {"id":"dark-lantern","name":"Dark Lantern","icon":"DL", asset: "/assets/items/dark-lantern.png","w":2,"h":2,"price":9,"rarity":"epic","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"deck-of-cards","name":"Deck of Cards","icon":"DOC", asset: "/assets/items/deck-of-cards.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"deerwood-guardian","name":"Deerwood Guardian","icon":"DG", asset: "/assets/items/deerwood-guardian.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"djinn-lamp","name":"Djinn Lamp","icon":"DL", asset: "/assets/items/djinn-lamp.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"draconic-orb","name":"Draconic Orb","icon":"DO", asset: "/assets/items/draconic-orb.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"dragon-nest","name":"Dragon Nest","icon":"DN", asset: "/assets/items/dragon-nest.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"eat-o-matic","name":"Eat-o-matic","icon":"EAT", asset: "/assets/items/eat-o-matic.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"electric-torch","name":"Electric Torch","icon":"ET", asset: "/assets/items/electric-torch.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"essence-of-steel","name":"Essence of Steel","icon":"EOS", asset: "/assets/items/essence-of-steel.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"fanfare","name":"Fanfare","icon":"FAN", asset: "/assets/items/fanfare.png","w":1,"h":1,"price":9,"rarity":"epic","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"flame","name":"Flame","icon":"FLA", asset: "/assets/items/flame.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"flame-badge","name":"Flame Badge","icon":"FB", asset: "/assets/items/flame-badge.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"flute","name":"Flute","icon":"FLU", asset: "/assets/items/flute.png","w":1,"h":2,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"friendly-fire","name":"Friendly Fire","icon":"FF", asset: "/assets/items/friendly-fire.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"frozen-flame","name":"Frozen Flame","icon":"FF", asset: "/assets/items/frozen-flame.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"furcifer-prime-subscription","name":"Furcifer Prime Subscription","icon":"FPS", asset: "/assets/items/furcifer-prime-subscription.png","w":1,"h":3,"price":6,"rarity":"rare","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"generator","name":"Generator","icon":"GEN", asset: "/assets/items/generator.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"gold-cube","name":"Gold Cube","icon":"GC", asset: "/assets/items/gold-cube.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"healing-herbs","name":"Healing Herbs","icon":"HH", asset: "/assets/items/healing-herbs.png","w":1,"h":1,"price":9,"rarity":"epic","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"heart-container","name":"Heart Container","icon":"HC", asset: "/assets/items/heart-container.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"heart-of-darkness","name":"Heart of Darkness","icon":"HOD", asset: "/assets/items/heart-of-darkness.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"hypercube","name":"Hypercube","icon":"HYP", asset: "/assets/items/hypercube.png","w":2,"h":2,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"improved-whetstone","name":"Improved Whetstone","icon":"IW", asset: "/assets/items/improved-whetstone.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"laboratory","name":"Laboratory","icon":"LAB", asset: "/assets/items/laboratory.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"leaf-badge","name":"Leaf Badge","icon":"LB", asset: "/assets/items/leaf-badge.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"lucky-clover","name":"Lucky Clover","icon":"LC", asset: "/assets/items/lucky-clover.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"lucky-piggy","name":"Lucky Piggy","icon":"LP", asset: "/assets/items/lucky-piggy.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["support","gold"],"star":"self","affects":["owner"],"desc":"While placed: gain 1 gold each time you enter the shop (adapted wiki Lucky Piggy; Luck/chance boost not modelled)","economy":{"shopEnteredGold":1}},
    {"id":"magic-ring","name":"Magic Ring","icon":"MR","w":2,"h":1,"price":9,"rarity":"epic","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","asset":"/assets/items/magic-ring.png","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"mana-orb","name":"Mana Orb","icon":"MO", asset: "/assets/items/mana-orb.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"maneki-neko","name":"Maneki-neko","icon":"MAN", asset: "/assets/items/maneki-neko.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"mega-clover","name":"Mega Clover","icon":"MC", asset: "/assets/items/mega-clover.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"miss-fortune","name":"Miss Fortune","icon":"MF", asset: "/assets/items/miss-fortune.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"mr-struggles","name":"Mr. Struggles","icon":"MS", asset: "/assets/items/mr-struggles.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"mrs-struggles","name":"Mrs. Struggles","icon":"MS", asset: "/assets/items/mrs-struggles.png","w":1,"h":2,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"nocturnal-lock-lifter","name":"Nocturnal Lock Lifter","icon":"NLL", asset: "/assets/items/nocturnal-lock-lifter.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"oil-lamp","name":"Oil Lamp","icon":"OL", asset: "/assets/items/oil-lamp.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"piercing-arrow","name":"Piercing Arrow","icon":"PA","w":1,"h":3,"price":9,"rarity":"epic","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","asset":"/assets/items/piercing-arrow.png","buff":{"damage":1}},
    {"id":"piggy-of-riches","name":"Piggy of Riches","icon":"POR", asset: "/assets/items/piggy-of-riches.png","w":1,"h":1,"price":10,"rarity":"epic","type":"support","tags":["support","gold"],"star":"self","affects":[],"desc":"While placed: generate 2 random gems to your stash when you enter the shop (adapted wiki Piggy of Riches)","economy":{"shopEnteredGems":2}},
    {"id":"piggybank","name":"Piggybank","icon":"PIG", asset: "/assets/items/piggybank.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["support","gold"],"star":"self","affects":["owner"],"desc":"While placed: gain 1 gold each time you enter the shop (wiki Piggybank)","economy":{"shopEnteredGold":1}},
    {"id":"plastic-cube","name":"Plastic Cube","icon":"PC", asset: "/assets/items/plastic-cube.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"platinum-customer-card","name":"Platinum Customer Card","icon":"PCC", asset: "/assets/items/platinum-customer-card.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"pocket-sand","name":"Pocket Sand","icon":"PS", asset: "/assets/items/pocket-sand.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"poison-grenade","name":"Poison Grenade","icon":"PG", asset: "/assets/items/poison-grenade.png","w":2,"h":2,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"poison-ivy","name":"Poison Ivy","icon":"PI", asset: "/assets/items/poison-ivy.png","w":1,"h":3,"price":4,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"present","name":"Present","icon":"PRE", asset: "/assets/items/present.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"prismatic-orb","name":"Prismatic Orb","icon":"PO", asset: "/assets/items/prismatic-orb.png","w":2,"h":1,"price":9,"rarity":"epic","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"prismatic-wand","name":"Prismatic Wand","icon":"PW", asset: "/assets/items/prismatic-wand.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"puzzle-badge","name":"Puzzle Badge","icon":"PB", asset: "/assets/items/puzzle-badge.png","w":1,"h":2,"price":3,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"rainbow-badge","name":"Rainbow Badge","icon":"RB", asset: "/assets/items/rainbow-badge.png","w":2,"h":1,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"red-orchid-collar","name":"Red Orchid Collar","icon":"ROC", asset: "/assets/items/red-orchid-collar.png","w":2,"h":2,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"repeater","name":"Repeater","icon":"REP", asset: "/assets/items/repeater.png","w":1,"h":3,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"resistor","name":"Resistor","icon":"RES", asset: "/assets/items/resistor.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"rope","name":"Rope","icon":"ROP", asset: "/assets/items/rope.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"scale","name":"Scale","icon":"SCA", asset: "/assets/items/scale.png","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"shaman-mask","name":"Shaman Mask","icon":"SM", asset: "/assets/items/shaman-mask.png","w":1,"h":2,"price":9,"rarity":"epic","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"shepherd-s-crook","name":"Shepherd's Crook","icon":"SC", asset: "/assets/items/shepherd-s-crook.png","w":2,"h":1,"price":4,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"shiny-shell","name":"Shiny Shell","icon":"SS", asset: "/assets/items/shiny-shell.png","w":2,"h":2,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"sir-sand","name":"Sir Sand","icon":"SS", asset: "/assets/items/sir-sand.png","w":1,"h":3,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"skull-badge","name":"Skull Badge","icon":"SB", asset: "/assets/items/skull-badge.png","w":1,"h":1,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"snowball","name":"Snowball","icon":"SNO", asset: "/assets/items/snowball.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"spiked-collar","name":"Spiked Collar","icon":"SC", asset: "/assets/items/spiked-collar.png","w":1,"h":1,"price":6,"rarity":"rare","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +1 dmg","buff":{"damage":1}},
    {"id":"spirit-bells","name":"Spirit Bells","icon":"SB", asset: "/assets/items/spirit-bells.png","w":1,"h":2,"price":4,"rarity":"common","type":"support","tags":["support"],"star":"plus","affects":["weapon"],"desc":"Adjacent weapons +10% Crit","buff":{"crit":0.1}},
    {"id":"spring-loader","name":"Spring Loader","icon":"SL", asset: "/assets/items/spring-loader.png","w":2,"h":1,"price":3,"rarity":"common","type":"support","tags":["support"],"star":"self","affects":["owner"],"desc":"Owner Regen +1 stack while placed","passive":{"star":"self","affects":["owner"],"regen":1}},
    {"id":"stable-recombobulator","name":"Stable Recombobulator","icon":"SR", asset: "/assets/items/stable-recombobulator.png","w":2,"h":2,"price":9,"rarity":"epic","type":"support","tags":["support","arcane"],"star":"self","affects":["owner"],"desc":"Gain 1 Mana every 4s while placed","triggers":[{"trigger":"onTick","interval":4,"mana":1,"internalCooldown":4}]},
    {"id":"blowgun","name":"Cherrywood Fukiya","icon":"CF","w":1,"h":3,"price":4,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"4-7 dmg every 1.2s; onHit proc","asset":"/assets/items/blowgun.png","damage":6,"damageMin":4,"damageMax":7,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"shadow-cloak","name":"Shadow Cloak","icon":"SC","w":1,"h":1,"price":3,"rarity":"common","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 3 Block every 2.5s","asset":"/assets/items/shadow-cloak.png","passive":{"star":"self","affects":["owner"],"block":3,"interval":2.5}},
    {"id":"crossbow","name":"Saint's Arbalest","icon":"SSA","w":2,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"5-8 dmg every 1.4s; onHit proc","asset":"/assets/items/crossbow.png","damage":7,"damageMin":5,"damageMax":8,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"flail","name":"Himejima's Spiked Flail","icon":"HSS","w":1,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"7-10 dmg every 1.8s; onCrit proc","asset":"/assets/items/flail.png","damage":9,"damageMin":7,"damageMax":10,"accuracy":85,"staminaCost":2,"sockets":2,"cooldown":1.8,"triggers":[{"trigger":"onCrit","empower":1,"chance":0.4,"internalCooldown":2}]},
    {"id":"javelin","name":"Hrunting","icon":"H","w":1,"h":2,"price":3,"rarity":"common","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"3-5 dmg every 0.7s, +10% Crit","asset":"/assets/items/javelin.png","damage":4,"damageMin":3,"damageMax":5,"accuracy":95,"staminaCost":1,"sockets":1,"cooldown":0.7,"crit":0.1},
    {"id":"longbow","name":"Sacred Longbow of Mount Azusa","icon":"SLO","w":2,"h":1,"price":6,"rarity":"rare","type":"weapon","tags":["weapon","heavy"],"star":"self","affects":[],"desc":"9-13 dmg every 2s","asset":"/assets/items/longbow.png","damage":11,"damageMin":9,"damageMax":13,"accuracy":82,"staminaCost":3,"sockets":2,"cooldown":2},
    {"id":"mace","name":"Hassaikai","icon":"H","w":2,"h":2,"price":4,"rarity":"common","type":"weapon","tags":["weapon","ranged"],"star":"self","affects":[],"desc":"4-7 dmg every 1.3s, ranged","asset":"/assets/items/mace.png","damage":6,"damageMin":4,"damageMax":7,"accuracy":90,"staminaCost":2,"sockets":1,"cooldown":1.3,"ranged":true},
    {"id":"scimitar","name":"Kikoku","icon":"K","w":1,"h":3,"price":3,"rarity":"common","type":"weapon","tags":["weapon","arcane","blade"],"star":"self","affects":[],"desc":"3-6 dmg every 1.1s; onHit proc","asset":"/assets/items/scimitar.png","damage":5,"damageMin":3,"damageMax":6,"accuracy":92,"staminaCost":1,"sockets":1,"cooldown":1.1,"triggers":[{"trigger":"onHit","mana":1,"internalCooldown":0.5}]},
    {"id":"sling","name":"Sling of David","icon":"SOD","w":1,"h":1,"price":9,"rarity":"epic","type":"weapon","tags":["weapon","blade"],"star":"self","affects":[],"desc":"4-10 dmg every 1.2s; onHit proc","asset":"/assets/items/sling.png","damage":7,"damageMin":4,"damageMax":10,"accuracy":90,"staminaCost":1,"sockets":2,"cooldown":1.2,"triggers":[{"trigger":"onHit","poison":1,"chance":0.5,"internalCooldown":0.8}]},
    {"id":"throwing-knife","name":"Flying Raijin Kunai","icon":"FRK","w":2,"h":1,"price":4,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"4-7 dmg every 1.3s; onHit proc","asset":"/assets/items/throwing-knife.png","damage":6,"damageMin":4,"damageMax":7,"accuracy":90,"staminaCost":1,"sockets":1,"cooldown":1.3,"triggers":[{"trigger":"onHit","cold":1,"chance":0.4,"internalCooldown":1}]},
    {"id":"war-pick","name":"Kabutowari","icon":"K","w":1,"h":1,"price":3,"rarity":"common","type":"weapon","tags":["weapon"],"star":"self","affects":[],"desc":"5-8 dmg every 1.4s; onHit proc","asset":"/assets/items/war-pick.png","damage":7,"damageMin":5,"damageMax":8,"accuracy":88,"staminaCost":2,"sockets":1,"cooldown":1.4,"triggers":[{"trigger":"onHit","vampirism":1,"chance":0.3,"internalCooldown":1.2}]},
    {"id":"winged-helm","name":"Winged Helm","icon":"WH","w":1,"h":2,"price":6,"rarity":"rare","type":"support","tags":["defence","support"],"star":"self","affects":["owner"],"desc":"Gain 5 Block every 2.5s","asset":"/assets/items/winged-helm.png","passive":{"star":"self","affects":["owner"],"block":5,"interval":2.5}},
];

// --- Footprint variety pass ---------------------------------------------------
// Most 2x2 rects become L-trominoes (4 orientations, hash-assigned per def)
// so bags can interlock shapes creatively; masks are subsets of the original
// footprint, so pre-existing saved layouts stay valid. Shields and heavy
// weapons keep their solid 2x2 block. A curated set of big weapons grows to
// 2x3/3x2/3x1/1x3 (sanitizeLayout now skips items that no longer fit instead
// of rejecting whole builds, so old ghosts degrade gracefully).
const L_TROMINO_MASKS: Array<Array<[number, number]>> = [
  [[0, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [0, 1]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 1], [1, 0], [1, 1]],
];
const FULL_2X2_KEEP = new Set(["shield", "gemshield"]);
function hashDefId(id: string): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
for (const def of ITEM_DEFS) {
  if (!def.mask && def.w === 2 && def.h === 2 && !FULL_2X2_KEEP.has(def.id) && !def.tags?.includes("heavy")) {
    def.mask = L_TROMINO_MASKS[hashDefId(def.id) % 4];
  }
}
const SIZE_OVERRIDES: Record<string, { w: number; h: number; mask?: Array<[number, number]> }> = {
  greatsword: { w: 2, h: 3 },
  "impractically-large-greatsword": { w: 3, h: 2 },
  "dragon-knight": { w: 1, h: 3 },
  "death-scythe": { w: 1, h: 3 },
  longbow: { w: 3, h: 1 },
  "obsidian-dragon": { w: 2, h: 2 },
  "thor-s-hammer": { w: 2, h: 2 },
  crossbow: { w: 3, h: 2, mask: [[0, 0], [1, 0], [2, 0], [1, 1]] },
};
for (const [id, size] of Object.entries(SIZE_OVERRIDES)) {
  const def = ITEM_DEFS.find((d) => d.id === id);
  if (!def) continue;
  def.w = size.w; def.h = size.h;
  if (size.mask) def.mask = size.mask;
  else delete def.mask;
}

// --- 5-tier Gemstone progression & missing 2-of-a-kind defs -------------------
// Chipped (common) -> Flawed (rare) -> Regular (epic, existing base id) ->
// Flawless (legendary, recipeOnly) -> Perfect (godly, recipeOnly).
export type GemFamily = "ruby" | "topaz" | "sapphire" | "emerald" | "amethyst";
export const GEM_FAMILIES: GemFamily[] = ["ruby", "topaz", "sapphire", "emerald", "amethyst"];
const GEM_TIER_META = [
  { prefix: "chipped-",  label: "Chipped",  rarity: "common",    price: 2,  recipeOnly: false, tier: 1 },
  { prefix: "flawed-",   label: "Flawed",   rarity: "rare",      price: 4,  recipeOnly: false, tier: 2 },
  { prefix: "",          label: "Regular",  rarity: "epic",      price: 6,  recipeOnly: false, tier: 3 },
  { prefix: "flawless-", label: "Flawless", rarity: "legendary", price: 10, recipeOnly: true,  tier: 4 },
  { prefix: "perfect-",  label: "Perfect",  rarity: "godly",     price: 16, recipeOnly: true,  tier: 5 },
] as const;

const GEM_FAMILY_META: Record<GemFamily, { title: string; code: string; buffFor: (tier: number) => Record<string, number>; descFor: (tier: number) => string }> = {
  ruby: {
    title: "Ruby", code: "R",
    buffFor: (t) => ({ damage: t, crit: +(0.08 + t * 0.04).toFixed(2) }),
    descFor: (t) => `Weapon: +${t} dmg, ${15 + t * 5}% Lifesteal. Armor: +${10 + t * 5}% Healing. Loose: ${t + 1} dmg/3.5s (100% lifesteal).`,
  },
  topaz: {
    title: "Topaz", code: "T",
    buffFor: (t) => ({ accuracy: 2 + t }),
    descFor: (t) => `Weapon: CD ×${[1, 0.93, 0.89, 0.85, 0.8, 0.74][t]}, +${2 + t}% Acc, 25% Stun. Armor: +${15 + t * 10}% Stun Resist. Loose: +1 Luck/4s.`,
  },
  sapphire: {
    title: "Sapphire", code: "S",
    buffFor: (t) => ({ crit: +(t * 0.03).toFixed(2) }),
    descFor: (t) => `Weapon: +${t <= 2 ? 1 : t - 1} Cold on hit, +${t * 3}% Crit. Armor: +1 Mana, +${t * 2} Block/3s. Loose: +1 Mana/4s.`,
  },
  emerald: {
    title: "Emerald", code: "E",
    buffFor: (t) => ({ poison: t }),
    descFor: (t) => `Weapon: +${t} Poison on hit. Armor: +${t} Resist, +1 Regen/4s. Loose: +${t} Poison adj, +1 Resist.`,
  },
  amethyst: {
    title: "Amethyst", code: "A",
    buffFor: (t) => ({ damage: Math.ceil(t / 2), crit: +(0.05 + t * 0.05).toFixed(2) }),
    descFor: (t) => `Weapon: +${t >= 4 ? 2 : 1} Nullify & +1 Unhealing on hit. Armor: +${t} Reflect, +10% Crit Resist. Loose: +1 Unhealing/4s.`,
  },
};

export interface SpecialGemSpec {
  weaponDesc: string; armorDesc: string; looseDesc: string;
  weaponStats?: { damage?: number; crit?: number; accuracy?: number; poison?: number };
  weaponTrigger?: TriggerDef;
  armorPassive?: PassiveDef;
  armorTrigger?: TriggerDef;
  looseTrigger?: TriggerDef;
}
export const SPECIAL_GEM_SPECS: Record<string, SpecialGemSpec> = {
  "burning-coal": {
    weaponDesc: "+1 Heat on hit", armorDesc: "+2 Heat & +3 Block/3s", looseDesc: "Adj +1 dmg; +1 Heat/4s",
    weaponTrigger: { trigger: "onHit", heat: 1, internalCooldown: 1.0 },
    armorPassive: { heat: 2 }, armorTrigger: { trigger: "onTick", interval: 3, block: 3, internalCooldown: 3 },
    looseTrigger: { trigger: "onTick", interval: 4, heat: 1, internalCooldown: 4 },
  },
  "lump-of-coal": {
    weaponDesc: "+1 dmg, +1 Heat on hit", armorDesc: "+1 Heat & +15% Stun Resist", looseDesc: "Adj +1 dmg",
    weaponStats: { damage: 1 }, weaponTrigger: { trigger: "onHit", heat: 1, chance: 0.5, internalCooldown: 1.2 },
    armorPassive: { heat: 1, stunResist: 0.15 },
  },
  "corrupted-crystal": {
    weaponDesc: "+1 Unhealing & +1 Blind on hit", armorDesc: "+2 Reflect & +10% DR", looseDesc: "+1 Unhealing/4s",
    weaponTrigger: { trigger: "onHit", unhealing: 1, blind: 1, internalCooldown: 1.5 },
    armorPassive: { reflect: 2, damageReduction: 0.1 },
    looseTrigger: { trigger: "onTick", interval: 4, unhealing: 1, internalCooldown: 4 },
  },
  "badger-rune": {
    weaponDesc: "+1 Empower on hit", armorDesc: "+25% Stun Resist, +4 Block/3s", looseDesc: "+1 Empower at start",
    weaponTrigger: { trigger: "onHit", empower: 1, chance: 0.5, internalCooldown: 1.5 },
    armorPassive: { stunResist: 0.25 }, armorTrigger: { trigger: "onTick", interval: 3, block: 4, internalCooldown: 3 },
    looseTrigger: { trigger: "onBattleStart", empower: 1, internalCooldown: 9999 },
  },
  "hawk-rune": {
    weaponDesc: "+1 Luck & +1 Empower on crit", armorDesc: "+2 Dodge at start", looseDesc: "+1 Luck at start",
    weaponTrigger: { trigger: "onCrit", luck: 1, empower: 1, internalCooldown: 1.5 },
    armorPassive: { dodge: 2 },
    looseTrigger: { trigger: "onBattleStart", luck: 1, internalCooldown: 9999 },
  },
  "tiger-rune": {
    weaponDesc: "+10% Crit, +1 Heat on hit", armorDesc: "+2 Spikes at start", looseDesc: "+1 Spikes at start",
    weaponStats: { crit: 0.1 }, weaponTrigger: { trigger: "onHit", heat: 1, internalCooldown: 1.2 },
    armorPassive: { spikes: 2 },
    looseTrigger: { trigger: "onBattleStart", spikes: 1, internalCooldown: 9999 },
  },
  "elephant-rune": {
    weaponDesc: "35% Stun 0.5s on hit", armorDesc: "+20% Healing & +10% DR", looseDesc: "+15% Healing",
    weaponTrigger: { trigger: "onHit", stun: 0.5, chance: 0.35, internalCooldown: 2.5 },
    armorPassive: { healAmp: 0.2, damageReduction: 0.1 },
  },
  "tim": {
    weaponDesc: "+1 Luck on crit", armorDesc: "+2 Dodge & +1 Resist", looseDesc: "+1 Dodge at start",
    weaponTrigger: { trigger: "onCrit", luck: 1, internalCooldown: 1.0 },
    armorPassive: { dodge: 2, resist: 1 },
    looseTrigger: { trigger: "onBattleStart", dodge: 1, internalCooldown: 9999 },
  },
  "wisp": {
    weaponDesc: "+1 Mana & +1 Blind on hit", armorDesc: "1s Invulnerable at start", looseDesc: "+1 Mana/3s",
    weaponTrigger: { trigger: "onHit", mana: 1, blind: 1, chance: 0.5, internalCooldown: 1.5 },
    armorPassive: { invulnAtStart: 1.0 },
    looseTrigger: { trigger: "onTick", interval: 3, mana: 1, internalCooldown: 3 },
  },
};

export function gemInfo(id: string): { family: GemFamily; tier: number } | null {
  for (const fam of GEM_FAMILIES) {
    for (const tm of GEM_TIER_META) {
      if (id === `${tm.prefix}${fam}`) return { family: fam, tier: tm.tier };
    }
  }
  return null;
}

for (const fam of GEM_FAMILIES) {
  const fm = GEM_FAMILY_META[fam];
  for (const tm of GEM_TIER_META) {
    const id = `${tm.prefix}${fam}`;
    const existing = ITEM_DEFS.find((d) => d.id === id);
    if (existing) {
      // Align existing Regular tier gem with the 5-tier scale and ensure gem:true.
      existing.rarity = tm.rarity;
      existing.price = tm.price;
      existing.buff = fm.buffFor(tm.tier);
      existing.desc = fm.descFor(tm.tier);
      existing.gem = true;
      continue;
    }
    ITEM_DEFS.push({
      id,
      name: `${tm.label} ${fm.title}`,
      icon: `${tm.label[0]}${fm.code}`,
      asset: `/assets/items/${id}.png`,
      w: 1, h: 1,
      price: tm.price,
      rarity: tm.rarity,
      type: "support",
      tags: ["gem", "support"],
      star: "plus",
      affects: ["weapon"],
      buff: fm.buffFor(tm.tier),
      gem: true,
      recipeOnly: tm.recipeOnly || undefined,
      desc: fm.descFor(tm.tier),
    });
  }
}

// Mark all special gems as socketable and set their Weapon / Armor / Loose descriptions.
for (const [id, spec] of Object.entries(SPECIAL_GEM_SPECS)) {
  const def = ITEM_DEFS.find((d) => d.id === id);
  if (!def) continue;
  def.gem = true;
  def.desc = `Weapon: ${spec.weaponDesc}. Armor: ${spec.armorDesc}. Loose: ${spec.looseDesc}.`;
}

// Give Armor / Shield / Defence items real gem sockets (1 for common, 2 for rare+).
for (const def of ITEM_DEFS) {
  if (def.type !== "weapon" && !def.isBag && (def.tags || []).includes("defence") && !def.sockets) {
    def.sockets = def.rarity === "common" ? 1 : 2;
  }
}

// Expand buff/debuff/combat-layer sources across iconic existing weapons, armors, shields & supports.
const COMBAT_ARCHETYPE_UPDATES: Record<string, Partial<ItemDef>> = {
  // Empower sources
  "whetstone":       { passive: { star: "self", affects: ["owner"], empower: 1 }, desc: "Adjacent weapons +2 dmg; +1 Empower at battle start" },
  "gloves-of-power": { triggers: [{ trigger: "onTick", interval: 3, empower: 1, internalCooldown: 3 }], desc: "Gain 8 Block & +1 Empower every 3s" },
  "hero-sword":      { triggers: [{ trigger: "onHit", empower: 1, chance: 0.4, internalCooldown: 1.5 }], desc: "2-5 dmg; 40% onHit +1 Empower" },
  "forging-hammer":  { triggers: [{ trigger: "onAttack", empower: 1, internalCooldown: 2 }], desc: "Heavy hammer; onAttack +1 Empower (2s ICD)" },
  // Heat sources
  "burning-sword":   { triggers: [{ trigger: "onHit", heat: 1, internalCooldown: 1.0 }], desc: "Burning blade; onHit +1 Heat" },
  "burning-torch":   { triggers: [{ trigger: "onAttack", heat: 1, internalCooldown: 1.5 }], desc: "7-14 dmg; onAttack +1 Heat" },
  "blazing-spear":   { triggers: [{ trigger: "onHit", heat: 2, internalCooldown: 1.2 }], desc: "2-7 dmg every 0.7s, +10% Crit; onHit +2 Heat" },
  "sun-armor":       { passive: { star: "self", affects: ["owner"], block: 6, interval: 3, heat: 2 }, desc: "+2 Heat at start; +6 Block every 3s" },
  "sun-shield":      { triggers: [{ trigger: "onTick", interval: 3, heat: 1, block: 5, internalCooldown: 3 }], desc: "+5 Block & +1 Heat every 3s" },
  "flame":           { passive: { star: "self", affects: ["owner"], heat: 2 }, desc: "+2 Heat at battle start (4% faster)" },
  // Luck sources
  "lucky-clover":    { passive: { star: "self", affects: ["owner"], luck: 2 }, desc: "+2 Luck at battle start (+10% Accuracy)" },
  "lucky-piggy":     { passive: { star: "self", affects: ["owner"], luck: 1 }, desc: "+1g on shop entry; +1 Luck at battle start" },
  "fortuna-s-hope":  { triggers: [{ trigger: "onHit", luck: 1, internalCooldown: 1.5 }], desc: "Ranged bow; onHit +1 Luck" },
  "bow":             { triggers: [{ trigger: "onHit", luck: 1, chance: 0.35, internalCooldown: 1.5 }], desc: "4-7 dmg every 1.3s; 35% onHit +1 Luck" },
  "falcon-blade":    { triggers: [{ trigger: "onCrit", luck: 1, heat: 1, internalCooldown: 1.2 }], desc: "Swift blade; onCrit +1 Luck & +1 Heat" },
  // Spikes sources
  "spiked-shield":   { passive: { star: "self", affects: ["owner"], block: 4, interval: 3, blockChance: 0.25, spikes: 3 }, desc: "+3 Spikes at start; +4 Block/3s & 25% Block chance" },
  "spiked-wall":     { passive: { star: "self", affects: ["owner"], block: 8, interval: 3, spikes: 5 }, desc: "+5 Spikes at start; +8 Block every 3s" },
  "thorn-whip":      { triggers: [{ trigger: "onHit", spikes: 1, internalCooldown: 1.2 }], desc: "Whip; onHit +1 Spikes" },
  "pine-protector":  { passive: { star: "self", affects: ["owner"], block: 5, interval: 3, spikes: 2, resist: 1 }, desc: "+2 Spikes & +1 Resist at start; +5 Block/3s" },
  // Vampirism sources
  "blood-harvester": { passive: { star: "self", affects: ["owner"], vampirism: 2 }, triggers: [{ trigger: "onHit", vampirism: 1, internalCooldown: 1.5 }], desc: "+2 Vampirism at start; onHit +1 Vampirism" },
  "vampiric-gloves": { passive: { star: "self", affects: ["owner"], vampirism: 2, healAmp: 0.15 }, desc: "+2 Vampirism & +15% Healing at battle start" },
  "blood-goobert":   { triggers: [{ trigger: "onTick", interval: 3, vampirism: 1, heal: 3, internalCooldown: 3 }], desc: "Every 3s: +1 Vampirism and heal 3 HP" },
  "bloody-dagger":   { triggers: [{ trigger: "onHit", vampirism: 1, chance: 0.5, internalCooldown: 1.2 }], desc: "Fast dagger; 50% onHit +1 Vampirism" },
  // Blind sources
  "dark-lantern":    { triggers: [{ trigger: "onTick", interval: 3, blind: 1, internalCooldown: 3 }], desc: "Adj weapons +1 dmg; inflict +1 Blind every 3s" },
  "moon-shield":     { passive: { star: "self", affects: ["owner"], block: 6, interval: 3, blockChance: 0.25 }, triggers: [{ trigger: "onTick", interval: 3.5, blind: 1, internalCooldown: 3.5 }], desc: "+6 Block/3s, 25% Block; inflict +1 Blind/3.5s" },
  "moon-armor":      { passive: { star: "self", affects: ["owner"], block: 5, interval: 3, dodge: 1 }, triggers: [{ trigger: "onTick", interval: 4, blind: 1, internalCooldown: 4 }], desc: "+1 Dodge at start; +5 Block/3s & +1 Blind/4s" },
  "jynx-staff":      { triggers: [{ trigger: "onHit", cold: 1, blind: 1, chance: 0.45, internalCooldown: 1.2 }], desc: "5-11 dmg; 45% onHit +1 Cold & +1 Blind" },
  // Reflect, Resist, Dodge, Stun Resist, Heal Amp, Invulnerability, Stun, Nullify, Unhealing
  "shiny-mantle":    { passive: { star: "self", affects: ["owner"], reflect: 2, resist: 2 }, desc: "+2 Reflect & +2 Resist stacks at battle start" },
  "holy-armor":      { passive: { star: "self", affects: ["owner"], block: 6, interval: 3, resist: 2, healAmp: 0.2 }, desc: "+2 Resist, +20% Healing; +6 Block every 3s" },
  "winged-boots":    { passive: { star: "self", affects: ["owner"], dodge: 2, heat: 1 }, desc: "+2 Dodge & +1 Heat at battle start" },
  "leather-armor":   { passive: { star: "self", affects: ["owner"], block: 4, interval: 3, dodge: 1, stunResist: 0.2 }, desc: "+1 Dodge, +20% Stun Resist; +4 Block every 3s" },
  "cap-of-resilience": { passive: { star: "self", affects: ["owner"], block: 8, interval: 3, critResist: 0.15, stunResist: 0.35 }, desc: "+35% Stun Resist, +15% Crit Resist; +8 Block/3s" },
  "corrupted-armor": { passive: { star: "self", affects: ["owner"], block: 6, interval: 3, reflect: 2 }, triggers: [{ trigger: "onTick", interval: 3.5, unhealing: 1, internalCooldown: 3.5 }], desc: "+2 Reflect; +6 Block/3s & inflict +1 Unhealing/3.5s" },
  "magitecc-armor":  { passive: { star: "self", affects: ["owner"], block: 8, interval: 3, damageReduction: 0.08, invulnAtStart: 1.5 }, desc: "1.5s Invulnerable at start; +8 Block/3s & +8% DR" },
  "club":            { triggers: [{ trigger: "onHit", stun: 0.4, chance: 0.25, internalCooldown: 2.5 }], desc: "6-9 dmg every 1.7s; 25% onHit Stun 0.4s" },
  "thor-s-hammer":   { triggers: [{ trigger: "onHit", stun: 0.7, chance: 0.35, internalCooldown: 2.2 }], desc: "7-14 dmg; 35% onHit Stun 0.7s" },
  "staff-of-unhealing": { triggers: [{ trigger: "onHit", unhealing: 2, nullify: 1, internalCooldown: 1.5 }], desc: "OnHit: +2 Unhealing (-20% heal) & +1 Nullify" },
  "null-blade":      { triggers: [{ trigger: "onHit", nullify: 1, internalCooldown: 1.2 }], desc: "OnHit: +1 Nullify (blocks opponent's next buff)" },
  "rainbow-potion":  { triggers: [{ trigger: "onBattleStart", heal: 8, overhealToBlock: true, invuln: 1.5, reflect: 1, resist: 1, internalCooldown: 9999 }], desc: "Battle start: heal 8 (overheal->Block), 1.5s Invuln, +1 Reflect & +1 Resist" },
};
for (const [id, patch] of Object.entries(COMBAT_ARCHETYPE_UPDATES)) {
  const def = ITEM_DEFS.find((d) => d.id === id);
  if (!def) continue;
  Object.assign(def, patch);
}

// Missing 2-of-a-kind recipe defs (Twine + Twine -> Rope, Magic Ring + Magic Ring -> Superior Ring)
if (!ITEM_DEFS.some((d) => d.id === "twine")) {
  ITEM_DEFS.push({
    id: "twine", name: "Twine", icon: "TW", asset: "/assets/items/twine.png",
    w: 1, h: 1, price: 2, rarity: "common", type: "support", tags: ["support"],
    star: "plus", affects: ["weapon"], buff: { accuracy: 4 },
    desc: "Adjacent weapons +4% Accuracy (2× Twine → Rope)",
  });
}
if (!ITEM_DEFS.some((d) => d.id === "superior-ring")) {
  ITEM_DEFS.push({
    id: "superior-ring", name: "Superior Ring", icon: "SR", asset: "/assets/items/superior-ring.png",
    w: 1, h: 1, price: 10, rarity: "epic", type: "support", tags: ["support", "arcane"],
    star: "plus", affects: ["weapon"], buff: { damage: 2, crit: 0.15, accuracy: 8 },
    recipeOnly: true,
    desc: "Adjacent weapons +2 dmg, +15% Crit, +8% Acc (2× Magic Ring)",
  });
}

// --- Real Bag Containers (slots + per-bag effects for items inside) ----------
interface BagConfig {
  w: number; h: number; mask?: Array<[number, number]>;
  price: number; rarity: string; desc: string; bagEffect?: BagEffect;
}
const BAG_CONFIGS: Record<string, BagConfig> = {
  "leather-bag":             { w: 2, h: 2, price: 4, rarity: "common", desc: "Bag (2×2): adds 4 inventory slots." },
  "fanny-pack":              { w: 2, h: 1, price: 4, rarity: "rare",   desc: "Bag (2×1): items inside trigger 10% faster.", bagEffect: { speedPct: 10 } },
  "ranger-bag":              { w: 2, h: 2, price: 5, rarity: "rare",   desc: "Bag (2×2): weapons inside gain +10% Crit.", bagEffect: { crit: 0.1 } },
  "potion-belt":             { w: 2, h: 1, price: 4, rarity: "rare",   desc: "Bag (2×1): +2 Block at battle start per item inside.", bagEffect: { startBlockPerItem: 2 } },
  "stamina-sack":            { w: 2, h: 1, price: 4, rarity: "common", desc: "Bag (2×1): +1 max Stamina; weapons inside cost 0.2 less Stamina.", bagEffect: { maxStamina: 1, staminaDiscount: 0.2 } },
  "protective-purse":        { w: 1, h: 2, price: 4, rarity: "common", desc: "Bag (1×2): +2 Block at battle start per item inside.", bagEffect: { startBlockPerItem: 2 } },
  "scholar-bag":             { w: 2, h: 2, price: 5, rarity: "rare",   desc: "Bag (2×2): +1 Mana at battle start per item inside.", bagEffect: { startManaPerItem: 1 } },
  "storage-coffin":          { w: 2, h: 2, price: 5, rarity: "rare",   desc: "Bag (2×2): weapons inside inflict +1 Poison on hit.", bagEffect: { poison: 1 } },
  "fire-pit":                { w: 2, h: 1, price: 5, rarity: "rare",   desc: "Bag (2×1): weapons inside +1 dmg and trigger 5% faster.", bagEffect: { damage: 1, speedPct: 5 } },
  "duffle-bag":              { w: 2, h: 2, price: 4, rarity: "common", desc: "Bag (2×2): weapons inside +1 dmg.", bagEffect: { damage: 1 } },
  "holdall":                 { w: 2, h: 2, price: 4, rarity: "common", desc: "Bag (2×2): weapons inside +5% Accuracy.", bagEffect: { accuracy: 5 } },
  "utility-pouch":           { w: 1, h: 2, price: 3, rarity: "common", desc: "Bag (1×2): items inside trigger 5% faster.", bagEffect: { speedPct: 5 } },
  "relic-case":              { w: 2, h: 1, price: 5, rarity: "rare",   desc: "Bag (2×1): weapons inside +1 dmg and +5% Crit.", bagEffect: { damage: 1, crit: 0.05 } },
  "sewing-case":             { w: 1, h: 2, price: 8, rarity: "legendary", desc: "Bag (1×2): items inside trigger 15% faster.", bagEffect: { speedPct: 15 } },
  "vineweave-basket":        { w: 2, h: 2, price: 4, rarity: "common", desc: "Bag (2×2): +1 Regen stack per Food item inside.", bagEffect: { regenPerFood: 1 } },
  "box-of-prosperity":       { w: 2, h: 1, price: 5, rarity: "rare",   desc: "Bag (2×1): +1g on shop entry if an item is inside.", bagEffect: { shopGoldIfFilled: 1 } },
  "sack-of-surprises":       { w: 2, h: 1, price: 5, rarity: "rare",   desc: "Bag (2×1): weapons inside +8% Crit.", bagEffect: { crit: 0.08 } },
  "offering-bowl":           { w: 2, h: 1, price: 5, rarity: "rare",   desc: "Bag (2×1): +1 Mana at battle start per item inside.", bagEffect: { startManaPerItem: 1 } },
  "port-o-charger":          { w: 2, h: 1, price: 6, rarity: "epic",   desc: "Bag (2×1): items inside trigger 12% faster.", bagEffect: { speedPct: 12 } },
  "box-of-cogs":             { w: 2, h: 2, price: 9, rarity: "legendary", desc: "Bag (2×2): items inside trigger 12% faster, weapons +1 dmg.", bagEffect: { speedPct: 12, damage: 1 } },
  "bag-of-giving":           { w: 2, h: 2, price: 9, rarity: "legendary", desc: "Bag (2×2): weapons inside +2 dmg.", bagEffect: { damage: 2 } },
  "puzzlebox":               { w: 2, h: 2, mask: [[0, 0], [1, 0], [0, 1]], price: 4, rarity: "common", desc: "L-Bag (3 slots): weapons inside +5% Accuracy.", bagEffect: { accuracy: 5 } },
  "puzzlebag-of-endurance":  { w: 2, h: 2, mask: [[0, 0], [1, 0], [0, 1]], price: 4, rarity: "common", desc: "L-Bag (3 slots): +2 Block at battle start per item inside.", bagEffect: { startBlockPerItem: 2 } },
  "puzzlebag-of-energy":     { w: 2, h: 2, mask: [[0, 0], [1, 0], [0, 1]], price: 9, rarity: "legendary", desc: "L-Bag (3 slots): items inside trigger 12% faster.", bagEffect: { speedPct: 12 } },
  "puzzlebag-of-improvement":{ w: 2, h: 2, mask: [[0, 0], [1, 0], [0, 1]], price: 5, rarity: "rare",   desc: "L-Bag (3 slots): weapons inside +1 dmg.", bagEffect: { damage: 1 } },
  "puzzlebag-of-love":       { w: 2, h: 2, mask: [[0, 0], [1, 0], [0, 1]], price: 4, rarity: "common", desc: "L-Bag (3 slots): +1 Regen stack per Food item inside.", bagEffect: { regenPerFood: 1 } },
  "puzzlebag-of-ruin":       { w: 2, h: 2, mask: [[0, 0], [1, 0], [0, 1]], price: 6, rarity: "epic",   desc: "L-Bag (3 slots): weapons inside +10% Crit and +1 Poison.", bagEffect: { crit: 0.1, poison: 1 } },
};
for (const [id, cfg] of Object.entries(BAG_CONFIGS)) {
  const def = ITEM_DEFS.find((d) => d.id === id);
  if (!def) continue;
  def.isBag = true;
  def.type = "bag";
  def.tags = ["bag"];
  def.star = "self";
  def.affects = [];
  delete def.buff;
  delete def.passive;
  def.w = cfg.w;
  def.h = cfg.h;
  if (cfg.mask) def.mask = cfg.mask;
  else delete def.mask;
  def.price = cfg.price;
  def.rarity = cfg.rarity;
  def.desc = cfg.desc;
  if (cfg.bagEffect) def.bagEffect = cfg.bagEffect;
}

// Starter Backpack (fixed 4×3 = 12 tiles, cannot be sold) + Li'l Chestnut (trade pet).
if (!ITEM_DEFS.some((d) => d.id === "starter-backpack")) {
  ITEM_DEFS.push({
    id: "starter-backpack", name: "Starter Backpack", icon: "BAG", asset: "/assets/items/leather-bag.png",
    w: 4, h: 3, price: 0, rarity: "common", type: "bag", tags: ["bag"],
    star: "self", affects: [], isBag: true, unsellable: true, recipeOnly: true,
    desc: "Starter Backpack (4×3): holds your items. Buy more bags to expand your board.",
  });
}
if (!ITEM_DEFS.some((d) => d.id === "lil-chestnut")) {
  ITEM_DEFS.push({
    id: "lil-chestnut", name: "Li'l Chestnut", icon: "LC", asset: "/assets/items/squirrel.png",
    w: 1, h: 1, price: 7, rarity: "epic", type: "support", tags: ["pet", "support", "gold"],
    star: "plus", affects: ["weapon", "support"],
    economy: { tradeChance: 0.4, starGoldSpeedPct: true },
    desc: "While placed: +40% Trade Offer chance. Adjacent items trigger +1% faster per gold they cost (max +30%).",
  });
}

// Customer Card, Platinum Customer Card, and Scale: real rarity-upgrade & Trade Offer effects.
const TRADE_DEF_UPDATES: Record<string, Partial<ItemDef>> = {
  "customer-card": {
    rarity: "rare", price: 4, tags: ["support", "gold"], star: "self", affects: ["owner"],
    economy: { shopRarityUpgrades: 1, tradeChance: 0.1 },
    desc: "While placed: upgrades 1 shop item's rarity on shop entry or reroll; +10% Trade Offer chance.",
  },
  "platinum-customer-card": {
    rarity: "legendary", price: 8, recipeOnly: true, tags: ["support", "gold"], star: "self", affects: ["owner"],
    buff: undefined,
    economy: { shopRarityUpgrades: 2, tradeChance: 0.25 },
    desc: "While placed: upgrades 2 shop items' rarity on shop entry or reroll; +25% Trade Offer chance.",
  },
  "scale": {
    rarity: "rare", price: 4, tags: ["support", "gold"], star: "plus", affects: ["weapon"],
    buff: { crit: 0.1 },
    economy: { tradeChance: 0.15 },
    desc: "Adjacent weapons +10% Crit; +15% Trade Offer chance while placed.",
  },
};
for (const [id, patch] of Object.entries(TRADE_DEF_UPDATES)) {
  const def = ITEM_DEFS.find((d) => d.id === id);
  if (!def) continue;
  Object.assign(def, patch);
  if (patch.buff === undefined && "buff" in patch) delete def.buff;
}

// --- Higher rarities: promote top epics & recipe results to Legendary / Godly ---
const EPIC_WEAPON_IDS = new Set([
  "sling", "crossbow", "longbow", "flail", "scimitar", "war-pick",
  "hero-longsword", "falcon-blade", "bloodthorne", "katana", "darksaber",
  "demonic-flask", "death-scythe", "dragon-knight", "staff-of-unhealing",
  "null-blade", "burning-sword", "forging-hammer", "thorn-whip",
  "fortuna-s-hope", "villain-sword", "very-long-spear", "impractically-large-greatsword",
  "magic-torch", "fire-wand", "frost-wand", "mana-thirst", "light-saber",
  "sun-spear", "vampiric-dagger", "poison-dagger", "double-axe",
]);
const LEGENDARY_IDS = new Set([
  "greatsword", "gemshield", "kusanagi", "searing-pan", "frostbite", "blood-harvester",
  "burning-torch", "cupdrake", "emerald-whelp", "jynx-staff", "ripsaw-blade", "snow-stick",
  "war-scythe", "spiked-wall", "cap-of-resilience", "gloves-of-power", "cauldron",
  "dark-lantern", "shaman-mask", "stable-recombobulator", "piggy-of-riches",
  "superior-ring", "platinum-customer-card",
]);
const GODLY_IDS = new Set([
  "obsidian-dragon", "thor-s-hammer", "magitecc-armor", "lightning-in-a-bottle",
  "rainbow-goobert-fluffyloaf-prismacrust", "turbo-shelly",
  "akuma-oni-cleaver", "archstaff", "blazing-spear", "molten-greatsword",
  "enraged-phoenix", "prismatic-orb",
]);
for (const def of ITEM_DEFS) {
  if (GODLY_IDS.has(def.id)) {
    def.rarity = "godly";
    if (def.price > 0 && def.price < 13 && !def.isBag) def.price = 13;
  } else if (LEGENDARY_IDS.has(def.id)) {
    def.rarity = "legendary";
    if (def.price > 0 && def.price < 10 && !def.isBag) def.price = 10;
  } else if (EPIC_WEAPON_IDS.has(def.id) && def.type === "weapon") {
    def.rarity = "epic";
    if (def.price > 0 && def.price < 8) def.price = 8;
  }
}

// --- Weapon Overhaul: rarity-scaled DPS, archetype identity, sockets & accurate descriptions ---
// Every weapon is tuned so Common < Rare < Epic < Legendary < Godly in both raw power and
// mechanical identity (fast daggers, ranged bows, heavy stun/crit weapons, arcane mana engines,
// low-stamina pets), with hand-crafted signature overrides for Legendary/Godly/core weapons.
const WEAPON_SIGNATURE_OVERRIDES: Record<string, Partial<ItemDef>> = {
  // Core Common starters
  "dagger":      { damage: 2, damageMin: 2, damageMax: 3, cooldown: 0.75, accuracy: 96, staminaCost: 0.6, crit: 0.05, sockets: 1 },
  "sword":       { damage: 4, damageMin: 3, damageMax: 5, cooldown: 1.15, accuracy: 92, staminaCost: 1.0, crit: 0.05, sockets: 1 },
  "spear":       { damage: 6, damageMin: 5, damageMax: 8, cooldown: 1.55, accuracy: 90, staminaCost: 1.3, crit: 0.05, sockets: 1, ranged: true },
  "club":        { damage: 7, damageMin: 6, damageMax: 9, cooldown: 1.85, accuracy: 86, staminaCost: 1.7, crit: 0, sockets: 1, triggers: [{ trigger: "onHit", stun: 0.4, chance: 0.25, internalCooldown: 2.5 }] },
  "pan":         { damage: 6, damageMin: 5, damageMax: 7, cooldown: 1.9, accuracy: 90, staminaCost: 1.4, crit: 0, sockets: 1, scaling: { tag: "food", per: 2 } },
  "wand":        { damage: 4, damageMin: 3, damageMax: 5, cooldown: 1.1, accuracy: 95, staminaCost: 0.9, crit: 0, sockets: 1, triggers: [{ trigger: "onHit", mana: 1, internalCooldown: 0.8 }] },
  // Core Rare
  "bow":         { damage: 7, damageMin: 5, damageMax: 9, cooldown: 1.25, accuracy: 92, staminaCost: 1.2, crit: 0.1, sockets: 1, ranged: true, triggers: [{ trigger: "onHit", luck: 1, chance: 0.45, internalCooldown: 1.4 }] },
  "axe":         { damage: 11, damageMin: 9, damageMax: 13, cooldown: 1.8, accuracy: 86, staminaCost: 2.0, crit: 0.15, sockets: 2 },
  "staff":       { damage: 6, damageMin: 5, damageMax: 8, cooldown: 1.35, accuracy: 95, staminaCost: 1.1, crit: 0.05, sockets: 2, triggers: [{ trigger: "onAttack", manaCost: 2, bonusPerMana: 4, internalCooldown: 0.5 }] },
  // Legendary signature weapons (8.5 - 11.2 DPS + strong sockets/effects)
  "greatsword":       { damage: 21, damageMin: 17, damageMax: 25, cooldown: 2.1, accuracy: 86, staminaCost: 2.4, crit: 0.2, sockets: 3, triggers: [{ trigger: "onCrit", empower: 2, internalCooldown: 1.5 }] },
  "kusanagi":         { damage: 12, damageMin: 10, damageMax: 14, cooldown: 1.1, accuracy: 96, staminaCost: 1.3, crit: 0.25, sockets: 3, triggers: [{ trigger: "onCrit", heat: 2, internalCooldown: 1.0 }] },
  "searing-pan":      { damage: 13, damageMin: 11, damageMax: 16, cooldown: 1.75, accuracy: 92, staminaCost: 1.6, crit: 0.1, sockets: 2, scaling: { tag: "food", per: 3 }, triggers: [{ trigger: "onHit", heat: 2, poison: 1, internalCooldown: 1.4 }] },
  "frostbite":        { damage: 12, damageMin: 9, damageMax: 15, cooldown: 1.2, accuracy: 94, staminaCost: 1.3, crit: 0.2, sockets: 2, triggers: [{ trigger: "onHit", cold: 2, internalCooldown: 1.0 }] },
  "blood-harvester":  { damage: 16, damageMin: 13, damageMax: 20, cooldown: 1.75, accuracy: 90, staminaCost: 1.9, crit: 0.15, sockets: 2, passive: { star: "self", affects: ["owner"], vampirism: 3 }, triggers: [{ trigger: "onHit", vampirism: 1, internalCooldown: 1.2 }] },
  "burning-torch":    { damage: 15, damageMin: 12, damageMax: 18, cooldown: 1.6, accuracy: 92, staminaCost: 1.5, crit: 0.15, sockets: 2, triggers: [{ trigger: "onAttack", heat: 2, internalCooldown: 1.2 }] },
  "cupdrake":         { damage: 10, damageMin: 8, damageMax: 13, cooldown: 1.1, accuracy: 94, staminaCost: 0.7, crit: 0.15, sockets: 2, ranged: true, triggers: [{ trigger: "onHit", heat: 1, luck: 1, chance: 0.6, internalCooldown: 1.2 }] },
  "emerald-whelp":    { damage: 10, damageMin: 8, damageMax: 12, cooldown: 1.05, accuracy: 95, staminaCost: 0.7, crit: 0.15, sockets: 2, ranged: true, triggers: [{ trigger: "onHit", poison: 2, internalCooldown: 1.0 }] },
  "jynx-staff":       { damage: 12, damageMin: 9, damageMax: 15, cooldown: 1.25, accuracy: 95, staminaCost: 1.2, crit: 0.15, sockets: 2, triggers: [{ trigger: "onHit", cold: 2, blind: 1, chance: 0.65, internalCooldown: 1.1 }] },
  "ripsaw-blade":     { damage: 17, damageMin: 14, damageMax: 21, cooldown: 1.65, accuracy: 90, staminaCost: 1.8, crit: 0.2, sockets: 2, triggers: [{ trigger: "onHit", empower: 1, spikes: 1, internalCooldown: 1.3 }] },
  "snow-stick":       { damage: 11, damageMin: 9, damageMax: 14, cooldown: 1.15, accuracy: 95, staminaCost: 1.1, crit: 0.2, sockets: 2, triggers: [{ trigger: "onHit", cold: 2, mana: 1, internalCooldown: 1.0 }] },
  "war-scythe":       { damage: 18, damageMin: 14, damageMax: 22, cooldown: 1.75, accuracy: 90, staminaCost: 2.0, crit: 0.25, sockets: 3, triggers: [{ trigger: "onHit", poison: 2, unhealing: 1, internalCooldown: 1.3 }] },
  // Godly signature weapons (11.5 - 15.0 DPS + 3 sockets + high-impact procs)
  "akuma-oni-cleaver": { damage: 22, damageMin: 18, damageMax: 27, cooldown: 1.7, accuracy: 92, staminaCost: 2.1, crit: 0.35, sockets: 3, triggers: [{ trigger: "onCrit", empower: 2, vampirism: 2, internalCooldown: 1.2 }] },
  "archstaff":         { damage: 14, damageMin: 11, damageMax: 17, cooldown: 1.15, accuracy: 98, staminaCost: 1.2, crit: 0.2, sockets: 3, triggers: [{ trigger: "onHit", mana: 2, internalCooldown: 0.8 }, { trigger: "onAttack", manaCost: 2, bonusPerMana: 6, internalCooldown: 0.5 }] },
  "blazing-spear":     { damage: 14, damageMin: 11, damageMax: 17, cooldown: 1.05, accuracy: 95, staminaCost: 1.3, crit: 0.25, sockets: 3, ranged: true, triggers: [{ trigger: "onHit", heat: 3, internalCooldown: 1.0 }] },
  "enraged-phoenix":   { damage: 14, damageMin: 12, damageMax: 17, cooldown: 1.1, accuracy: 95, staminaCost: 0.8, crit: 0.25, sockets: 3, ranged: true, triggers: [{ trigger: "onHit", heat: 2, regen: 1, internalCooldown: 1.1 }] },
  "molten-greatsword": { damage: 24, damageMin: 20, damageMax: 29, cooldown: 1.85, accuracy: 90, staminaCost: 2.2, crit: 0.25, sockets: 3, triggers: [{ trigger: "onHit", heat: 2, empower: 1, internalCooldown: 1.1 }] },
  "obsidian-dragon":   { damage: 18, damageMin: 15, damageMax: 22, cooldown: 1.3, accuracy: 94, staminaCost: 0.9, crit: 0.25, sockets: 3, ranged: true, triggers: [{ trigger: "onHit", heat: 2, empower: 1, internalCooldown: 1.2 }] },
  "thor-s-hammer":     { damage: 25, damageMin: 20, damageMax: 30, cooldown: 1.85, accuracy: 92, staminaCost: 2.2, crit: 0.25, sockets: 3, triggers: [{ trigger: "onHit", stun: 0.8, chance: 0.45, internalCooldown: 1.8 }] },
};

function describeTrigger(tr: TriggerDef): string {
  const when = tr.trigger === "onCrit" ? "onCrit" : tr.trigger === "onAttack" ? "onAttack" : "onHit";
  const pct = tr.chance != null && tr.chance < 1 ? `${Math.round(tr.chance * 100)}% ` : "";
  const parts: string[] = [];
  if (tr.manaCost && tr.bonusPerMana) parts.push(`spend ${tr.manaCost} Mana for +${tr.manaCost * tr.bonusPerMana} dmg`);
  if (tr.damage) parts.push(`+${tr.damage} bonus dmg`);
  if (tr.empower) parts.push(`+${tr.empower} Empower`);
  if (tr.heat) parts.push(`+${tr.heat} Heat`);
  if (tr.luck) parts.push(`+${tr.luck} Luck`);
  if (tr.regen) parts.push(`+${tr.regen} Regen`);
  if (tr.spikes) parts.push(`+${tr.spikes} Spikes`);
  if (tr.vampirism) parts.push(`+${tr.vampirism} Vampirism`);
  if (tr.mana) parts.push(`+${tr.mana} Mana`);
  if (tr.block) parts.push(`+${tr.block} Block`);
  if (tr.heal) parts.push(`heal ${tr.heal}`);
  if (tr.poison) parts.push(`+${tr.poison} Poison`);
  if (tr.cold) parts.push(`+${tr.cold} Cold`);
  if (tr.blind) parts.push(`+${tr.blind} Blind`);
  if (tr.stun) parts.push(`Stun ${tr.stun}s`);
  if (tr.unhealing) parts.push(`+${tr.unhealing} Unhealing`);
  if (tr.nullify) parts.push(`+${tr.nullify} Nullify`);
  return parts.length ? `${pct}${when}: ${parts.join(", ")}` : "";
}

function buildWeaponDesc(def: ItemDef): string {
  const lo = def.damageMin ?? def.damage ?? 1;
  const hi = def.damageMax ?? def.damage ?? lo;
  const cd = Number((def.cooldown ?? 1.2).toFixed(2));
  const head = [`${lo}–${hi} dmg / ${cd}s`];
  if (def.ranged) head.push("ranged");
  if ((def.crit || 0) > 0) head.push(`+${Math.round((def.crit || 0) * 100)}% Crit`);
  if (def.scaling) head.push(`+${def.scaling.per} dmg per adj ${def.scaling.tag}`);
  const trigTexts = (def.triggers || []).map(describeTrigger).filter(Boolean);
  return trigTexts.length ? `${head.join(", ")}; ${trigTexts.join("; ")}` : head.join(", ");
}

// Rebalance every weapon systematically by rarity + weapon archetype + footprint size.
const RARITY_DPS_BAND: Record<string, { min: number; max: number; sockets: number; critBase: number; price: number }> = {
  common:    { min: 3.0,  max: 4.3,  sockets: 1, critBase: 0.03, price: 4 },
  rare:      { min: 4.8,  max: 6.2,  sockets: 1, critBase: 0.08, price: 6 },
  epic:      { min: 6.7,  max: 8.3,  sockets: 2, critBase: 0.14, price: 8 },
  legendary: { min: 9.0,  max: 11.2, sockets: 2, critBase: 0.20, price: 11 },
  godly:     { min: 12.0, max: 14.8, sockets: 3, critBase: 0.25, price: 14 },
};

for (const def of ITEM_DEFS) {
  if (def.type !== "weapon") continue;
  const sig = WEAPON_SIGNATURE_OVERRIDES[def.id];
  if (sig) {
    Object.assign(def, sig);
    def.desc = buildWeaponDesc(def);
    continue;
  }

  const band = RARITY_DPS_BAND[def.rarity] || RARITY_DPS_BAND.common;
  const h = hashDefId(def.id);
  const frac = (h % 100) / 100; // deterministic 0..0.99 variety per weapon
  const cells = maskOf(def, 0).length;
  const idLower = def.id.toLowerCase();
  const tags = def.tags || [];

  const isPet = tags.includes("pet") || /(whelp|dragon|puppy|cat|panda|drake|phoenix|automanaton|golem|cupdrake)/.test(idLower);
  const isArcane = tags.includes("arcane") || /(wand|staff|scepter|rod|orb|tome|magic|spell)/.test(idLower);
  const isRanged = !!def.ranged || tags.includes("ranged") || /(bow|crossbow|sling|blowgun|gun|cannon|shuriken|kunai|throwing|spear|javelin)/.test(idLower);
  const isFast = /(dagger|knife|kunai|claw|fang|dart|needle|rapier|fukiya|whip|sai)/.test(idLower);
  const isHeavy = tags.includes("heavy") || cells >= 4 || /(greatsword|axe|hammer|mace|flail|scythe|club|cleaver|halberd|chainsaw|pick|lance|claymore)/.test(idLower);

  // Size bonus: bigger weapons (3+ cells) sit toward the top of their rarity band.
  const sizeFactor = Math.min(1, Math.max(0, (cells - 1) * 0.22 + frac * 0.55));
  const targetDps = band.min + (band.max - band.min) * sizeFactor;

  let cooldown: number;
  let accuracy: number;
  let staminaCost: number;
  let crit = band.critBase;

  if (isFast) {
    cooldown = +(0.75 + (h % 5) * 0.05).toFixed(2);
    accuracy = Math.min(98, 92 + (h % 5));
    staminaCost = isPet ? 0.6 : +(0.7 + (def.rarity === "common" ? 0 : 0.2)).toFixed(1);
    crit = +(band.critBase + 0.07).toFixed(2);
  } else if (isHeavy) {
    cooldown = +(1.65 + (h % 6) * 0.08).toFixed(2);
    accuracy = 85 + (h % 5);
    staminaCost = isPet ? 0.9 : +(1.8 + (cells >= 4 ? 0.4 : 0)).toFixed(1);
    crit = +(band.critBase + 0.05).toFixed(2);
  } else if (isArcane) {
    cooldown = +(1.15 + (h % 5) * 0.06).toFixed(2);
    accuracy = 94 + (h % 4);
    staminaCost = isPet ? 0.7 : 1.1;
  } else if (isRanged) {
    cooldown = +(1.15 + (h % 6) * 0.07).toFixed(2);
    accuracy = 90 + (h % 6);
    staminaCost = isPet ? 0.7 : 1.2;
    crit = +(band.critBase + 0.04).toFixed(2);
  } else {
    cooldown = +(1.1 + (h % 6) * 0.07).toFixed(2);
    accuracy = 90 + (h % 5);
    staminaCost = isPet ? 0.7 : +(1.1 + (cells >= 3 ? 0.3 : 0)).toFixed(1);
  }

  const avgDmg = Math.max(2, Math.round(targetDps * cooldown));
  const spread = Math.max(1, Math.round(avgDmg * 0.22));
  def.damage = avgDmg;
  def.damageMin = Math.max(1, avgDmg - spread);
  def.damageMax = avgDmg + spread;
  def.cooldown = cooldown;
  def.accuracy = accuracy;
  def.staminaCost = staminaCost;
  def.crit = Math.min(0.4, crit);
  def.ranged = isRanged;
  def.sockets = Math.min(3, band.sockets + (cells >= 4 && band.sockets < 3 ? 1 : 0));
  if (def.price > 0) {
    def.price = Math.max(3, band.price + (cells >= 4 ? 1 : 0) - (cells === 1 && def.rarity === "common" ? 1 : 0));
  }

  // Ensure Rare+ weapons without an existing trigger get a thematic signature proc.
  if ((!def.triggers || !def.triggers.length) && def.rarity !== "common") {
    const tierAmt = def.rarity === "godly" ? 3 : def.rarity === "legendary" || def.rarity === "epic" ? 2 : 1;
    if (isArcane) {
      def.triggers = [{ trigger: "onHit", mana: tierAmt, internalCooldown: 1.0 }];
    } else if (/(frost|ice|cold|snow|winter|glacier|chill)/.test(idLower)) {
      def.triggers = [{ trigger: "onHit", cold: tierAmt, chance: 0.6, internalCooldown: 1.1 }];
    } else if (/(fire|flame|burn|blaz|molten|sun|ember|pyre|torch|inferno)/.test(idLower)) {
      def.triggers = [{ trigger: "onHit", heat: tierAmt, chance: 0.65, internalCooldown: 1.1 }];
    } else if (/(poison|venom|toxic|viper|fang|thorn|plague|belladonna)/.test(idLower)) {
      def.triggers = [{ trigger: "onHit", poison: tierAmt, chance: 0.6, internalCooldown: 1.1 }];
    } else if (/(blood|vamp|crimson|leech|reap|scythe|dark)/.test(idLower)) {
      def.triggers = [{ trigger: "onHit", vampirism: Math.max(1, tierAmt - 1), chance: 0.55, internalCooldown: 1.3 }];
    } else if (isHeavy) {
      def.triggers = [{ trigger: "onCrit", empower: tierAmt, internalCooldown: 1.5 }];
    } else if (isRanged) {
      def.triggers = [{ trigger: "onHit", luck: tierAmt, chance: 0.5, internalCooldown: 1.3 }];
    } else {
      def.triggers = [{ trigger: "onCrit", heat: tierAmt, internalCooldown: 1.4 }];
    }
  }

  def.desc = buildWeaponDesc(def);
}

// --- Multi-cell support rebalance ---------------------------------------------
// Supports of 2+ cells (especially 3-cell L-tromino / 1x3 and 4-cell 2x2) should
// never sit at 1x1-tier flat +1 dmg / +1 regen / +1 mana. Scale their primary
// effect by footprint size + rarity, add a thematic secondary synergy, and
// rebuild `desc` from the actual buff/passive fields so tooltips stay truthful.
const SUPPORT_RARITY_TIER: Record<string, number> = {
  common: 0, rare: 1, epic: 2, legendary: 3, godly: 4,
};

function buildSupportDesc(def: ItemDef): string {
  const parts: string[] = [];
  const b = def.buff;
  if (b) {
    const bParts: string[] = [];
    if (b.damage) bParts.push(`+${b.damage} dmg`);
    if (b.crit) bParts.push(`+${Math.round(b.crit * 100)}% Crit`);
    if (b.speedPct) bParts.push(`+${b.speedPct}% Speed`);
    if (b.accuracy) bParts.push(`+${b.accuracy}% Acc`);
    if (b.poison) bParts.push(`+${b.poison} Poison/hit`);
    if (bParts.length) parts.push(`Adjacent weapons: ${bParts.join(", ")}`);
  }
  const p = def.passive;
  if (p) {
    if (p.block && p.interval) parts.push(`Gain ${p.block} Block every ${p.interval}s`);
    else if (p.block) parts.push(`+${p.block} Block at start`);
    if (p.heal && p.atStart) parts.push(`Heal ${p.heal} HP at battle start (excess becomes Block)`);
    else if (p.heal && p.interval) parts.push(`Heal ${p.heal} HP every ${p.interval}s`);
    if (p.mana && p.interval) parts.push(`Gain ${p.mana} Mana every ${p.interval}s`);
    if (p.blockChance) parts.push(`${Math.round(p.blockChance * 100)}% Block chance`);
    if (p.damageReduction) parts.push(`+${Math.round(p.damageReduction * 100)}% Damage Reduction`);
    if (p.critResist) parts.push(`+${Math.round(p.critResist * 100)}% Crit Resist`);
    if (p.healAmp) parts.push(`+${Math.round(p.healAmp * 100)}% Healing`);
    if (p.regen) parts.push(`+${p.regen} Regen`);
    if (p.empower) parts.push(`+${p.empower} Empower`);
    if (p.heat) parts.push(`+${p.heat} Heat`);
    if (p.luck) parts.push(`+${p.luck} Luck`);
    if (p.spikes) parts.push(`+${p.spikes} Spikes`);
    if (p.vampirism) parts.push(`+${p.vampirism} Vampirism`);
    if (p.reflect) parts.push(`+${p.reflect} Reflect`);
    if (p.resist) parts.push(`+${p.resist} Resist`);
    if (p.dodge) parts.push(`+${p.dodge} Dodge`);
  }
  return parts.length ? parts.join("; ") : def.desc;
}

for (const def of ITEM_DEFS) {
  if (def.type !== "support" || def.isBag || def.gem || def.economy) continue;
  const cells = maskOf(def, 0).length;
  if (cells < 2) continue;
  const tier = SUPPORT_RARITY_TIER[def.rarity] ?? 0;
  const sizeBonus = cells >= 4 ? 2 : cells === 3 ? 1 : 0;
  const idLower = def.id.toLowerCase();
  const h = hashDefId(def.id);
  let changed = false;

  // 1. Weak adjacent-damage buffers (e.g. 2x2 / 3-cell items that only gave +1 dmg)
  if (def.buff && (def.buff.damage || 0) === 1 && !(def.passive?.block && def.passive.block >= 8)) {
    def.buff = {
      ...def.buff,
      damage: 2 + sizeBonus + Math.floor(tier / 2),
    };
    if (cells >= 3) {
      if (h % 2 === 0) {
        def.buff.crit = Math.max(def.buff.crit || 0, +(0.08 + tier * 0.04).toFixed(2));
      } else {
        def.buff.speedPct = Math.max(def.buff.speedPct || 0, 8 + tier * 4);
      }
      def.passive = {
        star: "self",
        affects: ["owner"],
        ...(def.passive || {}),
        ...(h % 3 === 0 ? { empower: Math.max(def.passive?.empower || 0, 1 + Math.floor(tier / 2)) }
          : h % 3 === 1 ? { luck: Math.max(def.passive?.luck || 0, 1 + tier) }
          : { heat: Math.max(def.passive?.heat || 0, 1 + tier) }),
      };
    } else {
      def.buff.crit = Math.max(def.buff.crit || 0, +(0.05 + tier * 0.02).toFixed(2));
    }
    changed = true;
  }

  // 2. Weak crit-only buffers on 2+ cell items
  if (def.buff && (def.buff.crit || 0) > 0 && (def.buff.crit || 0) <= 0.12 && !(def.buff.damage)) {
    def.buff = {
      ...def.buff,
      crit: +(0.12 + sizeBonus * 0.05 + tier * 0.04).toFixed(2),
      ...(cells >= 3 ? { damage: 1 + Math.floor((tier + 1) / 2) } : {}),
    };
    if (cells >= 3) {
      def.passive = {
        star: "self",
        affects: ["owner"],
        ...(def.passive || {}),
        luck: Math.max(def.passive?.luck || 0, 1 + tier),
      };
    }
    changed = true;
  }

  // 3. Weak poison-only buffers on 2+ cell items
  if (def.buff && (def.buff.poison || 0) === 1 && !def.passive?.regen && !def.passive?.heal) {
    def.buff = {
      ...def.buff,
      poison: 2 + Math.floor((sizeBonus + tier) / 2),
      ...(cells >= 3 ? { damage: Math.max(def.buff.damage || 0, 1 + Math.floor(tier / 2)) } : {}),
    };
    if (cells >= 3) {
      def.passive = {
        star: "self",
        affects: ["owner"],
        ...(def.passive || {}),
        regen: Math.max(def.passive?.regen || 0, 1 + Math.floor(tier / 2)),
      };
    }
    changed = true;
  }

  // 4. Weak periodic block / armor / shield supports on 3+ cell items
  if (def.passive?.block && def.passive.interval && def.passive.block <= 5 && cells >= 3) {
    def.passive = {
      ...def.passive,
      block: 5 + sizeBonus * 2 + tier * 2,
      blockChance: Math.max(def.passive.blockChance || 0, +(0.2 + tier * 0.05).toFixed(2)),
      ...(cells >= 4 || tier >= 1 ? { damageReduction: Math.max(def.passive.damageReduction || 0, +(0.08 + tier * 0.03).toFixed(2)) } : {}),
      ...(/spik|thorn|wall|pine/.test(idLower) ? { spikes: Math.max(def.passive.spikes || 0, 1 + tier) } : {}),
      ...(/heart|vamp|blood/.test(idLower) ? { regen: Math.max(def.passive.regen || 0, 1 + Math.floor(tier / 2)) } : {}),
      ...(/sun|holy|crown|king/.test(idLower) ? { heat: Math.max(def.passive.heat || 0, 1 + tier) } : {}),
      ...(/moon|frost|frozen|ice|arcane/.test(idLower) ? { resist: Math.max(def.passive.resist || 0, 1 + tier) } : {}),
    };
    def.sockets = Math.max(def.sockets || 0, cells >= 4 ? 2 : 1);
    changed = true;
  }

  // 5. Weak regen-only supports on 2+ cell items
  if (def.passive?.regen === 1 && !def.buff && !def.passive.block && !def.passive.heal) {
    def.passive = {
      ...def.passive,
      regen: 2 + sizeBonus + Math.floor(tier / 2),
      ...(cells >= 3 ? { healAmp: Math.max(def.passive.healAmp || 0, +(0.1 + tier * 0.05).toFixed(2)) } : {}),
      ...(cells >= 3 ? { resist: Math.max(def.passive.resist || 0, 1 + Math.floor(tier / 2)) } : {}),
    };
    changed = true;
  }

  // 6. Weak periodic heal supports on 2+ cell items
  if (def.passive?.heal && def.passive.interval && def.passive.heal <= 2 && !def.passive.atStart) {
    def.passive = {
      ...def.passive,
      heal: 4 + sizeBonus * 2 + tier * 2,
      ...(cells >= 3 ? { regen: Math.max(def.passive.regen || 0, 1 + Math.floor(tier / 2)) } : {}),
    };
    changed = true;
  }

  // 7. Weak periodic mana supports on 2+ cell items
  if (def.passive?.mana === 1 && def.passive.interval) {
    def.passive = {
      ...def.passive,
      mana: 2 + Math.floor((sizeBonus + tier) / 2),
      ...(cells >= 3 ? { resist: Math.max(def.passive.resist || 0, 1 + Math.floor(tier / 2)) } : {}),
    };
    if (cells >= 3) {
      def.star = def.star === "self" ? "plus" : def.star;
      def.affects = def.affects?.length ? def.affects : ["weapon"];
      def.buff = {
        ...(def.buff || {}),
        speedPct: Math.max(def.buff?.speedPct || 0, 8 + tier * 4),
      };
    }
    changed = true;
  }

  if (changed) {
    def.desc = buildSupportDesc(def);
  }
}

export const RARITY_ORDER = ["common", "rare", "epic", "legendary", "godly"] as const;
export type Rarity = typeof RARITY_ORDER[number];

export const defById = (id: string): ItemDef => ITEM_DEFS.find((d) => d.id === id) as ItemDef;
export const isBagDef = (def?: ItemDef | null): boolean => !!def?.isBag;
export const isGemDef = (def?: ItemDef | null): boolean => !!def?.gem;

// Per-round shop rarity odds (Backpack Battles curve: Common 90% -> 20%,
// Epic unlocks at round 2, Legendary at round 4, Godly at round 6; all 20% by r12).
export const SHOP_ODDS_BY_ROUND: Array<Record<Rarity, number>> = [
  { common: 90, rare: 10, epic: 0,  legendary: 0,  godly: 0  }, // r1
  { common: 75, rare: 20, epic: 5,  legendary: 0,  godly: 0  }, // r2
  { common: 65, rare: 25, epic: 10, legendary: 0,  godly: 0  }, // r3
  { common: 50, rare: 30, epic: 15, legendary: 5,  godly: 0  }, // r4
  { common: 40, rare: 30, epic: 20, legendary: 10, godly: 0  }, // r5
  { common: 35, rare: 25, epic: 22, legendary: 13, godly: 5  }, // r6
  { common: 30, rare: 25, epic: 22, legendary: 15, godly: 8  }, // r7
  { common: 25, rare: 25, epic: 22, legendary: 18, godly: 10 }, // r8
  { common: 22, rare: 23, epic: 22, legendary: 20, godly: 13 }, // r9
  { common: 20, rare: 22, epic: 22, legendary: 20, godly: 16 }, // r10
  { common: 20, rare: 20, epic: 22, legendary: 20, godly: 18 }, // r11
  { common: 20, rare: 20, epic: 20, legendary: 20, godly: 20 }, // r12+
];
export function shopOddsForRound(round = 1): Record<Rarity, number> {
  const r = Math.max(1, Math.floor(round) || 1);
  return SHOP_ODDS_BY_ROUND[Math.min(r, SHOP_ODDS_BY_ROUND.length) - 1];
}
export const SHOP_TIER_WEIGHTS: Record<string, number> = { common: 70, rare: 25, epic: 5, legendary: 5, godly: 5 };
const SHOP_POOL_BY_RARITY: Record<string, string[]> = {};
const EARLY_BAG_POOL: string[] = [];
for (const d of ITEM_DEFS) {
  if (d.recipeOnly) continue;
  (SHOP_POOL_BY_RARITY[d.rarity] ||= []).push(d.id);
  if (d.isBag && (d.rarity === "common" || d.rarity === "rare")) EARLY_BAG_POOL.push(d.id);
}

// Footprint mask: list of [dx,dy] cell offsets. Defs may carry an explicit
// `mask` (L/T shapes); absent = the full w×h rectangle (back-compat, so every
// pre-mask def and every old saved ghost keeps its exact footprint). Rotation
// is in 90° steps (`rot` 0-3, applied repeatedly: [dx,dy] -> [maxY-dy, dx]);
// legacy boolean rot (true = one step) is accepted via normalizeRot. For a
// filled rectangle odd steps reduce exactly to the w/h swap.
export function normalizeRot(rot: unknown): number {
  if (rot === true) return 1;
  if (typeof rot !== "number" || !Number.isFinite(rot)) return 0;
  return ((Math.round(rot) % 4) + 4) % 4;
}

export function maskOf(def?: ItemDef | null, rot: number | boolean = 0): Array<[number, number]> {
  if (!def) return [];
  let cells: Array<[number, number]> = def.mask || (() => {
    const rect: Array<[number, number]> = [];
    for (let y = 0; y < def.h; y++) for (let x = 0; x < def.w; x++) rect.push([x, y]);
    return rect;
  })();
  cells = cells.map(([x, y]): [number, number] => [x, y]);
  const steps = normalizeRot(rot);
  for (let s = 0; s < steps; s++) {
    const maxY = Math.max(...cells.map((o) => o[1]));
    cells = cells.map(([x, y]): [number, number] => [maxY - y, x]);
  }
  return cells;
}

export const dimsOf = (def: ItemDef, rot: number | boolean): { w: number; h: number } => {
  if (def?.mask) {
    const cells = maskOf(def, rot);
    return { w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1 };
  }
  return normalizeRot(rot) % 2 === 1 ? { w: def.h, h: def.w } : { w: def.w, h: def.h };
};
// --- Gold / shop economy (Backpack Battles wiki shape; see CONTEXT §5) ----
// Gold received on entering the shop, rounds 1-18. Round-only: no win/loss,
// streak, lives or interest term is documented; unspent gold carries over.
// Rebalanced down ~31% vs the wiki table (260g -> 180g over 18 rounds): the
// wiki curve let a player bank a full preset deck (43-56g) by round 4-5, so
// early/mid income is cut deepest (incl. the old r8 +10 subclass-pick spike,
// now 12g) while the shape landmarks are kept — round-4 dip (7g trough
// through round 6), round-8 spike, round-9 dip (7g), and a late ramp back
// to the 16g cap at round 18. Beyond round 18 the wiki documents no further
// rows, so we clamp to the last value (16).
export const GOLD_BY_ROUND = [9, 9, 10, 7, 7, 7, 8, 12, 7, 10, 9, 9, 9, 11, 12, 13, 15, 16];
export const goldForRound = (round: number): number => {
  const r = Math.max(1, Math.floor(round) || 1);
  return GOLD_BY_ROUND[Math.min(r, GOLD_BY_ROUND.length) - 1];
};
// Reroll cost: n = rerolls already used this shop visit. First two cost 1g
// each, the next two 2g, then 3g for the remainder of the round (rebalanced
// from the old wiki curve of 1g x4, then 2g). The first two refreshes stay
// cheap, but deep cycling for a specific deck piece now costs 6g for four
// rerolls in a round (was 4g) and 12g for six (was 8g), so the income cut
// above is not undone by cheap shop-cycling.
export const rerollCostForCount = (n: number): number => {
  const k = Math.max(0, Math.floor(n) || 0);
  return k < 2 ? 1 : k < 4 ? 2 : 3;
};
// Sale/sell rounding: 50% rounded UP (wiki: sale is 50% discount rounding up,
// and that discounted price is also the sell value - Gold page). A def may
// override with a flat `sellValue` (Bunch of Coins sells for 5g flat).
export const salePriceOf = (price: number): number => Math.ceil(price / 2);
export const sellPriceOf = (def?: ItemDef | null): number => (def?.sellValue != null ? def.sellValue : Math.ceil((def?.price || 0) / 2));
// Effective buy price for a shop slot (sale flag from makeShop/reroll).
export function priceForSlot(slot?: ShopSlot | null): number {
  if (!slot?.defId) return 0;
  const def = defById(slot.defId);
  return slot.sale ? salePriceOf(def.price) : def.price;
}
// Customer Card adaptation: if a free first purchase is available this round,
// the price is 0 and the free use is reported consumed.
export function resolveBuyPrice(slot?: ShopSlot | null, freeFirstBuyAvailable = false): { price: number; usedFree: boolean } {
  if (freeFirstBuyAvailable) return { price: 0, usedFree: true };
  return { price: priceForSlot(slot), usedFree: false };
}
export const hasFirstBuyFree = (placed: PlacedItem[]): boolean =>
  (placed || []).some((p) => defById(p.defId)?.economy?.firstBuyFree);
// Shop-entered effects of PLACED items only (wiki: storage items are inert).
// Returns lump gold plus generated gem defIds (Box/Piggy of Riches adaptation;
// gems are this game's ruby/topaz/sapphire defs).
export const SHOP_ENTERED_GEM_IDS = GEM_FAMILIES.map((g) => `chipped-${g}`);
export function shopEnteredEffects(placed: PlacedItem[], drawGem: () => string = () => SHOP_ENTERED_GEM_IDS[(Math.random() * SHOP_ENTERED_GEM_IDS.length) | 0]): { gold: number; gems: string[] } {
  let gold = 0;
  const gems: string[] = [];
  const items = placedItems(placed || []);
  for (const p of placed || []) {
    const def = defById(p.defId);
    const eco = def?.economy;
    if (eco) {
      gold += eco.shopEnteredGold || 0;
      for (let i = 0; i < (eco.shopEnteredGems || 0); i++) gems.push(drawGem());
    }
    if (def?.isBag && def.bagEffect?.shopGoldIfFilled) {
      const bagSet = new Set(cellsOf(p).map((c) => c.x + "," + c.y));
      const hasAnyInside = items.some((it) => cellsOf(it).some((c) => bagSet.has(c.x + "," + c.y)));
      if (hasAnyInside) gold += def.bagEffect.shopGoldIfFilled;
    }
  }
  return { gold, gems };
}

export function cellsOf(item: PlacedItem): Array<{ x: number; y: number }> {
  const def = defById(item.defId);
  return maskOf(def, item.rot).map(([dx, dy]) => ({ x: item.x + dx, y: item.y + dy }));
}

export const placedBags = (placed: PlacedItem[]): PlacedItem[] =>
  (placed || []).filter((p) => isBagDef(defById(p.defId)));

export const placedItems = (placed: PlacedItem[]): PlacedItem[] =>
  (placed || []).filter((p) => !isBagDef(defById(p.defId)));

export function bagCellsOf(placed: PlacedItem[], ignoreUid: any = null): Set<string> {
  const out = new Set<string>();
  for (const b of placedBags(placed)) {
    if (b.uid === ignoreUid) continue;
    for (const c of cellsOf(b)) out.add(c.x + "," + c.y);
  }
  return out;
}

/** Bags whose cells overlap at least one cell of `item` (deduped per bag). */
export function bagsContainingItem(placed: PlacedItem[], item: PlacedItem): PlacedItem[] {
  if (isBagDef(defById(item.defId))) return [];
  const itemSet = new Set(cellsOf(item).map((c) => c.x + "," + c.y));
  return placedBags(placed).filter((b) => cellsOf(b).some((c) => itemSet.has(c.x + "," + c.y)));
}

/** Partition non-bag items relative to a placed bag: `inside` = all cells inside
 *  this bag; `straddling` = some cells inside this bag and some outside it. */
export function itemsInsideBag(placed: PlacedItem[], bag: PlacedItem): { inside: PlacedItem[]; straddling: PlacedItem[] } {
  const bagSet = new Set(cellsOf(bag).map((c) => c.x + "," + c.y));
  const inside: PlacedItem[] = [];
  const straddling: PlacedItem[] = [];
  for (const it of placedItems(placed)) {
    const cells = cellsOf(it);
    let inCount = 0;
    for (const c of cells) if (bagSet.has(c.x + "," + c.y)) inCount++;
    if (inCount === cells.length && cells.length > 0) inside.push(it);
    else if (inCount > 0) straddling.push(it);
  }
  return { inside, straddling };
}

export function canPlace(
  placed: PlacedItem[],
  defId: string,
  rot: number | boolean,
  x: number,
  y: number,
  ignoreUid: any = null,
  opts?: { ignoreBags?: boolean },
): boolean {
  const def = defById(defId);
  if (!def) return false;
  const wanted = new Set<string>();
  for (const [dx, dy] of maskOf(def, rot)) {
    const cx = x + dx, cy = y + dy;
    if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return false;
    wanted.add(cx + "," + cy);
  }
  if (isBagDef(def)) {
    return placedBags(placed).every(
      (b) => b.uid === ignoreUid || cellsOf(b).every((c) => !wanted.has(c.x + "," + c.y))
    );
  }
  if (!opts?.ignoreBags) {
    const allowed = bagCellsOf(placed);
    for (const k of wanted) if (!allowed.has(k)) return false;
  }
  return placedItems(placed).every(
    (p) => p.uid === ignoreUid || cellsOf(p).every((c) => !wanted.has(c.x + "," + c.y))
  );
}

/** Check whether a held bag AND its carried items fit at (x, y) on `placed`
 *  (where `placed` already has the bag and its carried items removed). */
export function canPlaceBagWithCarried(
  placed: PlacedItem[],
  bagDefId: string,
  bagRot: number | boolean,
  x: number,
  y: number,
  carried: CarriedItem[],
  ignoreUid: any = null,
): boolean {
  if (!canPlace(placed, bagDefId, bagRot, x, y, ignoreUid)) return false;
  if (!carried.length) return true;
  const virtualBag: PlacedItem = { uid: "__vbag", defId: bagDefId, x, y, rot: normalizeRot(bagRot) };
  const sim: PlacedItem[] = [...placed, virtualBag];
  for (const c of carried) {
    const nx = x + c.dx, ny = y + c.dy;
    if (!canPlace(sim, c.item.defId, c.item.rot, nx, ny)) return false;
    sim.push({ ...c.item, x: nx, y: ny });
  }
  return true;
}

/** Rotate a held bag by `dir` (+1 CW, -1 CCW) and rotate all carried items
 *  around the bag's bounding box so they remain inside the rotated bag. */
export function rotateCarriedWithBag(
  bagDef: ItemDef,
  bagRot: number,
  carried: CarriedItem[],
  dir: number,
): { rot: number; carried: CarriedItem[] } {
  const steps = ((dir % 4) + 4) % 4;
  let curRot = normalizeRot(bagRot);
  let curCarried = carried.map((c) => ({ item: { ...c.item }, dx: c.dx, dy: c.dy }));
  for (let s = 0; s < steps; s++) {
    const bagMask = maskOf(bagDef, curRot);
    const maxY = Math.max(...bagMask.map((o) => o[1]));
    curCarried = curCarried.map((c) => {
      const idef = defById(c.item.defId);
      const nextItemRot = (normalizeRot(c.item.rot) + 1) % 4;
      const oldCells = maskOf(idef, c.item.rot).map(([ox, oy]) => [c.dx + ox, c.dy + oy]);
      const rotCells = oldCells.map(([bx, by]) => [maxY - by, bx]);
      const newMinX = Math.min(...rotCells.map((p) => p[0]));
      const newMinY = Math.min(...rotCells.map((p) => p[1]));
      return { item: { ...c.item, rot: nextItemRot }, dx: newMinX, dy: newMinY };
    });
    curRot = (curRot + 1) % 4;
  }
  return { rot: curRot, carried: curCarried };
}

// Validate socketed gems on a raw layout entry. Returns the sanitized sockets
// array (possibly empty), or null when invalid: count must not exceed the
// host def's sockets, every id must be a gem def, and only hosts with sockets
// may carry any. Entries without a `sockets` field (old ghosts) are valid.
export function sanitizeSockets(raw: any): string[] | null {
  if (raw.sockets === undefined) return [];
  if (!Array.isArray(raw.sockets)) return null;
  const def = defById(raw.defId);
  if (!def) return null;
  if (raw.sockets.length > (def.sockets ?? 0)) return null;
  for (const g of raw.sockets) if (!isGemDef(defById(g))) return null;
  return [...raw.sockets];
}

// Validate a layout coming from the database / localStorage before trusting it.
// Bags are placed first, then non-bag items. Legacy layouts that contain NO
// bag entries (old ghosts, preset decks, older loadouts) are validated with
// `ignoreBags: true` so they keep working seamlessly.
export function sanitizeLayout(layout: any): PlacedItem[] | null {
  if (!Array.isArray(layout)) return null;
  const validEntries = layout
    .map((raw, i) => ({ raw, i }))
    .filter(({ raw }) => raw && ITEM_DEFS.some((d) => d.id === raw.defId));
  const hasAnyBag = validEntries.some(({ raw }) => isBagDef(defById(raw.defId)));
  const ordered = [
    ...validEntries.filter(({ raw }) => isBagDef(defById(raw.defId))),
    ...validEntries.filter(({ raw }) => !isBagDef(defById(raw.defId))),
  ];
  const placed: PlacedItem[] = [];
  for (const { raw, i } of ordered) {
    const sockets = sanitizeSockets(raw) ?? [];
    const item: PlacedItem = { uid: "g" + i, defId: raw.defId, x: raw.x | 0, y: raw.y | 0, rot: normalizeRot(raw.rot) };
    if (sockets.length) item.sockets = sockets;
    if (!canPlace(placed, item.defId, item.rot, item.x, item.y, null, { ignoreBags: !hasAnyBag })) continue;
    placed.push(item);
  }
  return placed.length ? placed : null;
}

export function adjacentItems(placed: PlacedItem[], item: PlacedItem): PlacedItem[] {
  const own = new Set(cellsOf(item).map((c) => c.x + "," + c.y));
  const neighbours = new Set();
  for (const { x, y } of cellsOf(item))
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]])
      if (!own.has(nx + "," + ny)) neighbours.add(nx + "," + ny);
  return placed.filter(
    (p) => p.uid !== item.uid && cellsOf(p).some((c) => neighbours.has(c.x + "," + c.y))
  );
}

// --- Star patterns -----------------------------------------------------------
export function starOffsetsFor(def?: ItemDef | null): Array<[number, number]> {
  if (!def?.star) return [];
  if (Array.isArray(def.star)) return def.star as Array<[number, number]>;
  return STAR_PATTERNS[def.star as string] || [];
}

export function starCellsOf(item: PlacedItem): Array<{ x: number; y: number }> {
  const def = defById(item.defId);
  const own = new Set(cellsOf(item).map((c) => c.x + "," + c.y));
  const squares = new Map<string, { x: number; y: number }>();
  for (const c of cellsOf(item))
    for (const [dx, dy] of starOffsetsFor(def)) {
      const x = c.x + dx, y = c.y + dy, k = x + "," + y;
      if (!own.has(k)) squares.set(k, { x, y });
    }
  return [...squares.values()];
}

export function matchesAffects(targetDef?: ItemDef | null, affects?: string[]): boolean {
  if (!targetDef) return false;
  if (!affects || affects.length === 0) return true;
  return affects.some(
    (spec) =>
      spec !== "owner" &&
      (spec === targetDef.type || spec === targetDef.id || (targetDef.tags || []).includes(spec))
  );
}

export function targetsForItem(placed: PlacedItem[], source: PlacedItem): PlacedItem[] {
  const def = defById(source.defId);
  if (!def || !starOffsetsFor(def).length) return [];
  const squares = new Set(starCellsOf(source).map((c) => c.x + "," + c.y));
  if (!squares.size) return [];
  return placed.filter(
    (p) =>
      p.uid !== source.uid &&
      !isBagDef(defById(p.defId)) &&
      matchesAffects(defById(p.defId), def.affects) &&
      cellsOf(p).some((c) => squares.has(c.x + "," + c.y))
  );
}

/** Bonus trigger speed % for a placed item from bags it sits inside + adjacent Li'l Chestnut. */
export function itemSpeedBonusPct(placed: PlacedItem[], item: PlacedItem): number {
  const def = defById(item.defId);
  if (!def || isBagDef(def)) return 0;
  let speedPct = 0;
  for (const bag of bagsContainingItem(placed, item)) {
    speedPct += defById(bag.defId)?.bagEffect?.speedPct || 0;
  }
  for (const source of placed) {
    const sdef = defById(source.defId);
    if (!sdef) continue;
    const touches = (sdef.economy?.starGoldSpeedPct || sdef.buff?.speedPct)
      && targetsForItem(placed, source).some((t) => t.uid === item.uid);
    if (!touches) continue;
    if (sdef.economy?.starGoldSpeedPct) {
      speedPct += Math.min(30, Math.max(0, def.price || 0));
    }
    if (sdef.buff?.speedPct) {
      speedPct += sdef.buff.speedPct;
    }
  }
  return speedPct;
}

// Effective stats for a placed weapon including support buffs, bag effects,
// Li'l Chestnut star-gold speed, its own generic `scaling` rule, its def crit
// field, and socketed-gem effects. Data-driven: no def-id counting here.
export function weaponStats(placed: PlacedItem[], item: PlacedItem): WeaponStats {
  const def = defById(item.defId);
  let bonusDmg = 0, poison = 0, critRaw = def.crit || 0, accBonus = 0;
  let staminaDiscount = 0;
  for (const source of placed) {
    const sdef = defById(source.defId);
    if (!sdef?.buff) continue;
    if (!targetsForItem(placed, source).some((t) => t.uid === item.uid)) continue;
    bonusDmg += sdef.buff.damage || 0;
    poison += sdef.buff.poison || 0;
    critRaw += sdef.buff.crit || 0;
    accBonus += sdef.buff.accuracy || 0;
  }
  // Bag effects for every bag whose tiles touch this weapon (deduped per bag).
  for (const bag of bagsContainingItem(placed, item)) {
    const eff = defById(bag.defId)?.bagEffect;
    if (!eff) continue;
    bonusDmg += eff.damage || 0;
    poison += eff.poison || 0;
    critRaw += eff.crit || 0;
    accBonus += eff.accuracy || 0;
    staminaDiscount += eff.staminaDiscount || 0;
  }
  // Self-scaling weapons (Pan family): +per per DISTINCT star-pattern target
  // carrying scaling.tag (targetsForItem already de-duplicates per pair).
  const scaling = def.scaling;
  if (scaling) {
    const targets = targetsForItem(placed, item).filter((p) =>
      (defById(p.defId).tags || []).includes(scaling.tag)
    );
    bonusDmg += targets.length * (scaling.per || 1);
  }
  let cooldownFactor = 1, coldOnHit = 0;
  const speedPct = itemSpeedBonusPct(placed, item);
  if (speedPct > 0) cooldownFactor /= (1 + speedPct / 100);
  const socketedGems = [...(item.sockets || [])];
  for (const gemId of socketedGems) {
    const info = gemInfo(gemId);
    if (info) {
      const { family, tier } = info;
      if (family === "ruby") { bonusDmg += tier; critRaw += 0.08 + tier * 0.04; }
      else if (family === "topaz") { cooldownFactor *= [1, 0.93, 0.89, 0.85, 0.8, 0.74][tier]; accBonus += 2 + tier; }
      else if (family === "sapphire") { coldOnHit += tier <= 2 ? 1 : tier - 1; critRaw += tier * 0.03; }
      else if (family === "emerald") { poison += tier; }
      else if (family === "amethyst") { bonusDmg += Math.ceil(tier / 2); critRaw += 0.05 + tier * 0.05; }
      continue;
    }
    const spec = SPECIAL_GEM_SPECS[gemId]?.weaponStats;
    if (spec) {
      bonusDmg += spec.damage || 0;
      critRaw += spec.crit || 0;
      accBonus += spec.accuracy || 0;
      poison += spec.poison || 0;
    }
  }
  const min = def.damageMin ?? def.damage ?? 0;
  const max = def.damageMax ?? def.damage ?? 0;
  return {
    damage: (def.damage || 0) + bonusDmg,
    damageMin: min + bonusDmg,
    damageMax: max + bonusDmg,
    accuracy: Math.min(100, Math.max(0, (def.accuracy ?? 100) + accBonus)),
    staminaCost: Math.max(0, +((def.staminaCost ?? 0) - staminaDiscount).toFixed(2)),
    sockets: def.sockets ?? 0,
    socketedGems,
    ranged: !!def.ranged,
    cooldown: Math.max(0.25, +((def.cooldown ?? 1) * cooldownFactor).toFixed(2)),
    poison,
    coldOnHit,
    crit: Math.min(0.6, critRaw),
    critChance: Math.min(0.6, critRaw),
    bonusDmg,
  };
}

// Resolve every placed def's `passive` self-aura + placed bag effects +
// armor-socketed & loose gem passives.
export function resolveSupports(placed: PlacedItem[]): Record<string, any> {
  const supports: Record<string, any> = {
    auras: [], regenStacks: 0, totalDamageReduction: 0, totalCritResist: 0, totalBlockChance: 0,
    totalStunResist: 0, totalHealAmp: 0, totalHealReduce: 0, invulnAtStart: 0,
    empowerStacks: 0, heatStacks: 0, luckStacks: 0, spikesStacks: 0, vampirismStacks: 0,
    reflectStacks: 0, resistStacks: 0, dodgeStacks: 0,
    bagStartBlock: 0, bagStartMana: 0, bagMaxStamina: 0,
  };
  const applyPassive = (p: PassiveDef): void => {
    supports.regenStacks += p.regen || 0;
    supports.empowerStacks += p.empower || 0;
    supports.heatStacks += p.heat || 0;
    supports.luckStacks += p.luck || 0;
    supports.spikesStacks += p.spikes || 0;
    supports.vampirismStacks += p.vampirism || 0;
    supports.reflectStacks += p.reflect || 0;
    supports.resistStacks += p.resist || 0;
    supports.dodgeStacks += p.dodge || 0;
    supports.totalDamageReduction += p.damageReduction || 0;
    supports.totalCritResist += p.critResist || 0;
    supports.totalBlockChance += p.blockChance || 0;
    supports.totalStunResist += p.stunResist || 0;
    supports.totalHealAmp += p.healAmp || 0;
    supports.totalHealReduce += p.healReduce || 0;
    supports.invulnAtStart += p.invulnAtStart || 0;
  };
  for (const item of placed) {
    const def = defById(item.defId);
    if (!def) continue;
    if (def.isBag && def.bagEffect) {
      const eff = def.bagEffect;
      supports.bagMaxStamina += eff.maxStamina || 0;
      const bagSet = new Set(cellsOf(item).map((c) => c.x + "," + c.y));
      const inside = placedItems(placed).filter((it) => cellsOf(it).some((c) => bagSet.has(c.x + "," + c.y)));
      if (eff.startBlockPerItem) supports.bagStartBlock += inside.length * eff.startBlockPerItem;
      if (eff.startManaPerItem) supports.bagStartMana += inside.length * eff.startManaPerItem;
      if (eff.regenPerFood) {
        const foods = inside.filter((it) => (defById(it.defId)?.tags || []).includes("food")).length;
        supports.regenStacks += foods * eff.regenPerFood;
      }
      continue;
    }
    // Armor/defence-socketed gem passives (distinct from weapon-socketed effects).
    if (def.type !== "weapon" && (item.sockets || []).length) {
      for (const gemId of item.sockets || []) {
        const info = gemInfo(gemId);
        if (info) {
          const { family, tier } = info;
          if (family === "ruby") supports.totalHealAmp += 0.1 + tier * 0.05;
          else if (family === "topaz") supports.totalStunResist += 0.15 + tier * 0.1;
          else if (family === "sapphire") supports.bagStartMana += 1;
          else if (family === "emerald") supports.resistStacks += tier;
          else if (family === "amethyst") { supports.reflectStacks += tier; supports.totalCritResist += 0.1; }
          continue;
        }
        const ap = SPECIAL_GEM_SPECS[gemId]?.armorPassive;
        if (ap) applyPassive(ap);
      }
    }
    // Loose gem passive bonuses (in backpack, not socketed).
    if (def.gem) {
      const info = gemInfo(def.id);
      if (info?.family === "emerald") supports.resistStacks += 1;
      if (def.id === "elephant-rune") supports.totalHealAmp += 0.15;
    }
    if (!def.passive) continue;
    const passive = def.passive;
    supports[item.defId] = (supports[item.defId] || 0) + 1;
    supports.auras.push({
      uid: item.uid, defId: item.defId,
      star: passive.star ?? def.star, affects: passive.affects ?? def.affects,
      passive,
    });
    applyPassive(passive);
    for (const [key, value] of Object.entries(passive)) {
      if (typeof value !== "number") continue;
      const cap = key[0].toUpperCase() + key.slice(1);
      if (key === "interval" || key === "cooldown") supports[item.defId + cap] = value;
      else supports[item.defId + cap] = (supports[item.defId + cap] || 0) + value;
    }
  }
  return supports;
}

// Build trigger-engine instances for a placed backpack (battle start).
export function triggerInstancesForPlaced(placed: PlacedItem[]): TriggerInstance[] {
  const instances: TriggerInstance[] = [];
  const push = (inst: TriggerInstance): number => instances.push({ ...inst, instanceId: `${inst.uid}:${instances.length}` });
  for (const item of placed) {
    const def = defById(item.defId);
    if (!def || def.isBag) continue;
    const speedPct = itemSpeedBonusPct(placed, item);
    const speedDiv = speedPct > 0 ? 1 + speedPct / 100 : 1;
    const templates = [...(def.triggers || [])];
    if (def.passive) {
      const p = def.passive;
      if (typeof p.block === "number")
        templates.push({ trigger: "onTick", interval: p.interval || 3, block: p.block, internalCooldown: p.interval || 3 });
      if (typeof p.heal === "number" && p.atStart)
        templates.push({ trigger: "onBattleStart", heal: p.heal, overhealToBlock: true, internalCooldown: 9999 });
    }
    // Loose gem periodic triggers (Backpack Battles rule: loose gems trigger on their own).
    if (def.gem) {
      const info = gemInfo(def.id);
      if (info) {
        const { family, tier } = info;
        if (family === "ruby") templates.push({ trigger: "onTick", interval: 3.5, damage: tier + 1, directLifesteal: 1, internalCooldown: 3.5 });
        else if (family === "topaz") templates.push({ trigger: "onTick", interval: 4, luck: 1, internalCooldown: 4 });
        else if (family === "sapphire") templates.push({ trigger: "onTick", interval: 4, mana: 1, internalCooldown: 4 });
        else if (family === "amethyst") templates.push({ trigger: "onTick", interval: 4, unhealing: 1, internalCooldown: 4 });
      } else {
        const lt = SPECIAL_GEM_SPECS[def.id]?.looseTrigger;
        if (lt) templates.push(lt);
      }
    }
    for (const t of templates) {
      const inst = { ...t, uid: item.uid, defId: def.id, label: def.name, icon: def.icon };
      if (speedDiv > 1 && inst.trigger === "onTick" && typeof inst.interval === "number") {
        inst.interval = Math.max(0.4, +(inst.interval / speedDiv).toFixed(2));
        if (typeof inst.internalCooldown === "number" && inst.internalCooldown < 100) {
          inst.internalCooldown = Math.max(0.4, +(inst.internalCooldown / speedDiv).toFixed(2));
        }
      }
      if (t.manaPerAdjacentArcane) {
        const arcane = targetsForItem(placed, item).filter((p) =>
          (defById(p.defId).tags || []).includes("arcane")
        );
        inst.mana = arcane.length * t.manaPerAdjacentArcane;
        if (!inst.mana) continue;
      }
      push(inst);
    }
    // Slot-aware socketed gem triggers (Weapon vs Armor/Defence).
    const isWeaponHost = def.type === "weapon";
    for (const gemId of item.sockets || []) {
      const gdef = defById(gemId);
      if (!gdef) continue;
      const info = gemInfo(gemId);
      if (info) {
        const { family, tier } = info;
        if (isWeaponHost) {
          if (family === "ruby") {
            push({ trigger: "onHit", lifestealPct: +(0.15 + tier * 0.05).toFixed(2), internalCooldown: 0.4, uid: item.uid, defId: gemId, label: `${gdef.name} (weapon)`, icon: gdef.icon });
          } else if (family === "topaz") {
            push({ trigger: "onHit", stun: +(0.3 + tier * 0.1).toFixed(2), chance: 0.25, internalCooldown: 2.5, uid: item.uid, defId: gemId, label: `${gdef.name} (weapon)`, icon: gdef.icon });
          } else if (family === "sapphire") {
            const cold = tier <= 2 ? 1 : tier - 1;
            push({ trigger: "onHit", cold, internalCooldown: 0.5, uid: item.uid, defId: gemId, label: `${gdef.name} (weapon)`, icon: gdef.icon });
          } else if (family === "amethyst") {
            push({ trigger: "onHit", nullify: tier >= 4 ? 2 : 1, unhealing: 1, internalCooldown: 1.5, uid: item.uid, defId: gemId, label: `${gdef.name} (weapon)`, icon: gdef.icon });
          }
        } else {
          if (family === "sapphire") {
            push({ trigger: "onTick", interval: 3, block: tier * 2, internalCooldown: 3, uid: item.uid, defId: gemId, label: `${gdef.name} (armor)`, icon: gdef.icon });
          } else if (family === "emerald") {
            push({ trigger: "onTick", interval: 4, regen: 1, internalCooldown: 4, uid: item.uid, defId: gemId, label: `${gdef.name} (armor)`, icon: gdef.icon });
          }
        }
        continue;
      }
      const spec = SPECIAL_GEM_SPECS[gemId];
      const trig = isWeaponHost ? spec?.weaponTrigger : spec?.armorTrigger;
      if (trig) {
        push({ ...trig, uid: item.uid, defId: gemId, label: `${gdef.name} (${isWeaponHost ? "weapon" : "armor"})`, icon: gdef.icon });
      }
    }
  }
  return instances;
}

export const placedWeapons = (placed: PlacedItem[]): PlacedItem[] =>
  placed.filter((p) => defById(p.defId).type === "weapon");

/** Every run starts with a fixed 4×3 Starter Backpack (12 tiles) centered on
 *  the 9×7 board and a weak dagger (Rule Breaker) inside it. */
export function startingBackpack(uid: any = 0): { placed: PlacedItem[]; stash: StashItem[] } {
  return {
    placed: [
      { uid: "starter-bag", defId: "starter-backpack", x: 2, y: 2, rot: 0 },
      { uid, defId: "dagger", x: 2, y: 2, rot: 0 },
    ],
    stash: [],
  };
}
export const countDef = (placed: PlacedItem[], id: string): number => placed.filter((p) => p.defId === id).length;

export function randomShopDef(round = 1, rng: () => number = Math.random): string {
  // Per-round tier-first draw (Backpack Battles odds table): recipeOnly results
  // are never in the pool, so recipes stay plans, not purchases.
  const odds = shopOddsForRound(round);
  const tiers = RARITY_ORDER.filter((t) => (odds[t] || 0) > 0 && (SHOP_POOL_BY_RARITY[t]?.length || 0) > 0);
  const total = tiers.reduce((s, t) => s + (odds[t] || 0), 0);
  let r = rng() * total;
  let tier: string = tiers[tiers.length - 1] || "common";
  for (const t of tiers) {
    r -= odds[t] || 0;
    if (r <= 0) { tier = t; break; }
  }
  const pool = SHOP_POOL_BY_RARITY[tier] || SHOP_POOL_BY_RARITY.common;
  return pool[(rng() * pool.length) | 0];
}

/** Early-round bag-aware shop drawer: rounds 1-4 while the player has <= 16 bag
 *  tiles get a 20% chance per slot to surface a common/rare bag so expansion
 *  feels natural. */
export function drawShopDefForRound(round = 1, bagTileCount = 12, rng: () => number = Math.random): string {
  if (round <= 4 && bagTileCount <= 16 && EARLY_BAG_POOL.length && rng() < 0.2) {
    return EARLY_BAG_POOL[(rng() * EARLY_BAG_POOL.length) | 0];
  }
  return randomShopDef(round, rng);
}

/** Upgrade up to N random non-reserved, non-sold shop slots by +1 rarity tier
 *  (Customer Card = +1, Platinum Customer Card = +2). Pure. */
export function upgradeShopSlots(shop: ShopSlot[], placed: PlacedItem[], rng: () => number = Math.random): ShopSlot[] {
  let upgrades = 0;
  for (const p of placed || []) {
    upgrades += defById(p.defId)?.economy?.shopRarityUpgrades || 0;
  }
  if (upgrades <= 0) return shop;
  const out = shop.map((s) => ({ ...s }));
  const eligible = out
    .map((s, idx) => ({ s, idx }))
    .filter(({ s }) => !s.sold && !s.reserved && RARITY_ORDER.indexOf((defById(s.defId)?.rarity || "common") as Rarity) < RARITY_ORDER.length - 1);
  for (let k = 0; k < upgrades && eligible.length > 0; k++) {
    const pickIdx = (rng() * eligible.length) | 0;
    const { s, idx } = eligible.splice(pickIdx, 1)[0];
    const curRank = RARITY_ORDER.indexOf((defById(s.defId)?.rarity || "common") as Rarity);
    const nextTier = RARITY_ORDER[Math.min(RARITY_ORDER.length - 1, curRank + 1)];
    const pool = SHOP_POOL_BY_RARITY[nextTier];
    if (!pool?.length) continue;
    out[idx] = { ...s, defId: pool[(rng() * pool.length) | 0], upgraded: true };
  }
  return out;
}

/** Trade offer chance from placed items (5% base + Customer Card / Platinum / Scale / Li'l Chestnut, cap 90%). */
export function tradeChanceForPlaced(placed: PlacedItem[]): number {
  let bonus = 0;
  for (const p of placed || []) bonus += defById(p.defId)?.economy?.tradeChance || 0;
  return Math.min(0.9, 0.05 + bonus);
}

/** Roll a shopkeeper Trade Offer: swap one owned non-starter-backpack item for
 *  a random shop-pool item of the same or +1 rarity tier (worth >= the wanted
 *  item's price). Returns null if no trade rolls or player owns no tradable item. */
export function rollTradeOffer(
  placed: PlacedItem[],
  stash: StashItem[],
  round = 1,
  rng: () => number = Math.random,
): TradeOffer | null {
  const chance = tradeChanceForPlaced(placed);
  if (rng() >= chance) return null;
  const ownedIds = [...placed, ...stash]
    .map((it) => it.defId)
    .filter((id) => {
      const d = defById(id);
      return d && !d.unsellable;
    });
  if (!ownedIds.length) return null;
  const wantDefId = ownedIds[(rng() * ownedIds.length) | 0];
  const wantDef = defById(wantDefId);
  const curRank = Math.max(0, RARITY_ORDER.indexOf((wantDef.rarity || "common") as Rarity));
  const maxUnlockedRank = round >= 6 ? 4 : round >= 4 ? 3 : round >= 2 ? 2 : 1;
  const targetRank = Math.min(RARITY_ORDER.length - 1, Math.max(curRank, Math.min(curRank + (rng() < 0.6 ? 1 : 0), maxUnlockedRank + 1)));
  const targetTier = RARITY_ORDER[targetRank];
  const pool = (SHOP_POOL_BY_RARITY[targetTier] || SHOP_POOL_BY_RARITY.common)
    .filter((id) => id !== wantDefId && (defById(id)?.price || 0) >= wantDef.price);
  const fallbackPool = (SHOP_POOL_BY_RARITY[targetTier] || SHOP_POOL_BY_RARITY.common).filter((id) => id !== wantDefId);
  const finalPool = pool.length ? pool : fallbackPool;
  if (!finalPool.length) return null;
  const giveDefId = finalPool[(rng() * finalPool.length) | 0];
  return { wantDefId, giveDefId };
}

// Shop offers 5 slots (Backpack Battles standard).
export const SHOP_SLOTS = 5;
export const SALE_CHANCE = 0.1;
const freshSlot = (drawFn: () => string, roll: () => number): ShopSlot => ({ defId: drawFn(), sold: false, reserved: false, sale: roll() < SALE_CHANCE });
export function makeShop(drawFn: () => string = () => randomShopDef(1), roll: () => number = Math.random): ShopSlot[] {
  return Array.from({ length: SHOP_SLOTS }, () => freshSlot(drawFn, roll));
}
// Reroll replaces every slot except RESERVED ones: sold (empty) slots refill,
// and unsold items the player doesn't want are replaced too (Reserve is the
// opt-out that keeps a liked item through rerolls). Bought slots stay sold
// until rerolled (no immediate refill on buy).
export function rerollShopSlots(shop: ShopSlot[], drawFn: () => string = () => randomShopDef(1), roll: () => number = Math.random): ShopSlot[] {
  return (shop || []).map((s) => (!s.reserved ? freshSlot(drawFn, roll) : { ...s }));
}
// True when a reroll would actually change something (at least one slot is
// not reserved); all-reserved shops must not charge for a no-op reroll.
export const shopHasRerollableSlot = (shop?: ShopSlot[] | null): boolean => (shop || []).some((s) => !s.reserved);
// Next-round shop: reserved slots carry over in place (sold=false, reserve kept,
// sale flag kept); every other slot is fresh. Pure; input never mutated.
export function carryReservedShop(prevShop: ShopSlot[], drawFn: () => string = () => randomShopDef(1), roll: () => number = Math.random): ShopSlot[] {
  const prev = prevShop || [];
  return Array.from({ length: SHOP_SLOTS }, (_, i) => {
    const s = prev[i];
    return s?.reserved && !s.sold ? { ...s } : freshSlot(drawFn, roll);
  });
}

// --- Recipes (Step 4) ---------------------------------------------------------
// { result, components[], catalysts[]? } — components are consumed, catalysts
// are shown in the book but NOT consumed (and not required to merge here;
// see README). Helpers are pure: inputs are never mutated.
export const RECIPES: Recipe[] = [
  // Sharpened / awakened weapons
  { result: "kusanagi", components: ["sword", "whetstone"], note: "A razor edge for the blade." },
  { result: "greatsword", components: ["sword", "sword"], note: "Two blades, one! Forge them into a greatsword." },
  { result: "molten-greatsword", components: ["sword", "ruby"], note: "Ruby heat melts the blade molten." },
  { result: "burning-sword", components: ["dagger", "ruby"], note: "Heat a dagger into a burning short blade." },
  { result: "halberd", components: ["spear", "spear"], note: "Lash two spears into a polearm." },
  { result: "longbow", components: ["bow", "bow"], note: "Bind two bows into one longbow." },
  // Elemental gem infusions
  { result: "akuma-oni-cleaver", components: ["axe", "ruby"], note: "A ruby core makes the cleaver thirsty." },
  { result: "searing-pan", components: ["pan", "ruby"], note: "The ruby heats the pan red-hot." },
  { result: "burning-torch", components: ["club", "ruby"], note: "A ruby-wrapped club becomes a torch." },
  { result: "frostbite", components: ["spear", "sapphire"], note: "Frost sapphire chills the spearhead." },
  { result: "ice-dragon", components: ["bow", "sapphire"], note: "Frost-tipped arrows wake an ice dragon." },
  { result: "blood-harvester", components: ["war-scythe", "ruby"], note: "Ruby edge drinks deep with every cut." },
  // Magic
  { result: "archstaff", components: ["wand", "crystal"], note: "A mana crystal crowns the wand." },
  { result: "lightning-staff", components: ["staff", "topaz"], note: "Topaz charge courses through the staff." },
  { result: "prismatic-orb", components: ["crystal", "crystal"], note: "Fuse two mana crystals into a prismatic orb." },
  { result: "corrupted-crystal", components: ["crystal", "ruby"], note: "A ruby corrupts the mana crystal." },
  // Defense & potions
  { result: "gemshield", components: ["shield", "ruby"], note: "Set a ruby into the shield face." },
  { result: "dragonscale-armor", components: ["shield", "shield"], note: "Layer two shields into plate armor." },
  { result: "rainbow-potion", components: ["potion", "crystal"], note: "Crystallized potion, bottled rainbow." },
  // Food & fun
  { result: "fruitplatter", components: ["banana", "carrot"], note: "A sweet-and-crunchy snack plate." },
  { result: "cupcake", components: ["carrot", "carrot"], note: "Bake two carrots into a carrot cupcake." },
  { result: "eggscalibur", components: ["pan", "amethyst-egg"], note: "Fry the dragon egg — breakfast weapon." },
  { result: "forging-hammer", components: ["club", "club"], note: "Twin clubs fused into a forge hammer." },
  // Exact 2-of-a-kind Backpack Battles recipes
  { result: "goobert", components: ["goobling", "goobling"], note: "Merge two Gooblings into a Goobert." },
  { result: "platinum-customer-card", components: ["customer-card", "customer-card"], note: "Upgrade two Customer Cards to Platinum." },
  { result: "rope", components: ["twine", "twine"], note: "Braid two Twine strands into Rope." },
  { result: "superior-ring", components: ["magic-ring", "magic-ring"], note: "Fuse two Magic Rings into a Superior Ring." },
  { result: "double-axe", components: ["axe", "axe"], note: "Join twin Axes into a Double Axe." },
  // Base + 2x / 4x identical-ingredient recipes
  { result: "hero-longsword", components: ["hero-sword", "whetstone", "whetstone"], note: "Hone a Hero Sword with 2× Whetstone." },
  { result: "falcon-blade", components: ["hero-sword", "gloves-of-haste", "gloves-of-haste"], note: "Twin Gloves of Haste turn a Hero Sword into Falcon Blade." },
  { result: "lucky-piggy", components: ["piggybank", "lucky-clover", "lucky-clover"], note: "2× Lucky Clover blesses the Piggybank." },
  { result: "sun-armor", components: ["holy-armor", "flame", "flame"], note: "Infuse Holy Armor with 2× Flame." },
  { result: "sun-shield", components: ["shield", "flame", "flame"], note: "Forge a Shield with 2× Flame." },
  { result: "burning-sword", components: ["hero-sword", "flame", "flame"], note: "Ignite a Hero Sword with 2× Flame." },
  { result: "burning-blade", components: ["hero-longsword", "flame", "flame"], note: "Ignite a Hero Longsword with 2× Flame." },
  { result: "molten-dagger", components: ["dagger", "flame", "flame"], note: "Superheat a Dagger with 2× Flame." },
  { result: "molten-spear", components: ["spear", "flame", "flame"], note: "Superheat a Spear with 2× Flame." },
  { result: "turbo-shelly", components: ["shelly", "flame", "flame"], note: "Boost Shelly with 2× Flame." },
  { result: "blazing-spear", components: ["molten-spear", "flame", "flame", "flame", "flame"], note: "Awaken Molten Spear with 4× Flame." },
  { result: "molten-greatsword", components: ["greatsword", "flame", "flame", "flame", "flame"], note: "Superheat a Greatsword with 4× Flame." },
  { result: "enraged-phoenix", components: ["phoenix", "flame", "flame", "flame", "flame"], note: "Stoke Phoenix with 4× Flame." },
  // 5-tier Gemstone upgrade chain: Chipped -> Flawed -> Regular -> Flawless -> Perfect
  ...GEM_FAMILIES.flatMap((fam) => {
    const title = GEM_FAMILY_META[fam].title;
    const tiers = GEM_TIER_META.map((tm) => ({ id: `${tm.prefix}${fam}`, label: tm.label }));
    return tiers.slice(0, -1).map((cur, i) => ({
      result: tiers[i + 1].id,
      components: [cur.id, cur.id],
      note: `Merge 2× ${cur.label} ${title} (in bag or sockets) into ${tiers[i + 1].label} ${title}.`,
    }));
  }),
];

/** Returns the 2-of-a-kind self-upgrade recipe for `defId` (e.g. 2× Sword -> Greatsword), or null. */
export function selfUpgradeRecipeFor(defId: string): Recipe | null {
  return RECIPES.find((r) => r.components.length === 2 && r.components[0] === defId && r.components[1] === defId) ?? null;
}

/** Returns all recipes in which `defId` is a component or catalyst. */
export function recipesUsingItem(defId: string): Recipe[] {
  return RECIPES.filter((r) => r.components.includes(defId) || (r.catalysts || []).includes(defId));
}

export interface RecipeHintEntry {
  recipe: Recipe;
  resultDef: ItemDef;
  partners: Array<{ def: ItemDef; owned: boolean }>;
  readyWithThis: boolean;
  isSelfUpgrade: boolean;
  ownedCopies: number;
  neededCopies: number;
}

/**
 * Checks whether `defId` participates in any recipes, and whether owning/buying
 * one copy of `defId` (when `assumeOneCopy` is true, e.g. a shop card) or
 * current ownership completes a recipe.
 */
export function recipePartnerStatus(
  defId: string,
  ownedDefIds: string[],
  assumeOneCopy = false,
): {
  total: number;
  readyCount: number;
  hasSelfUpgrade: boolean;
  selfUpgradeReady: boolean;
  entries: RecipeHintEntry[];
} {
  const matching = recipesUsingItem(defId);
  if (!matching.length) {
    return { total: 0, readyCount: 0, hasSelfUpgrade: false, selfUpgradeReady: false, entries: [] };
  }
  const rawPool = new Map<string, number>();
  for (const id of ownedDefIds) rawPool.set(id, (rawPool.get(id) || 0) + 1);
  const basePool = new Map(rawPool);
  if (assumeOneCopy) basePool.set(defId, (basePool.get(defId) || 0) + 1);

  const entries: RecipeHintEntry[] = [];
  let readyCount = 0;
  let hasSelfUpgrade = false;
  let selfUpgradeReady = false;
  for (const recipe of matching) {
    const resultDef = defById(recipe.result);
    if (!resultDef) continue;
    const isSelfUpgrade = recipe.components.length >= 2 && recipe.components.every((c) => c === defId);
    if (isSelfUpgrade) hasSelfUpgrade = true;
    const pool = new Map(basePool);
    // Reserve one copy of `defId` for this item itself.
    if ((pool.get(defId) || 0) > 0) pool.set(defId, (pool.get(defId) || 0) - 1);
    let skippedSelf = false;
    const partners: Array<{ def: ItemDef; owned: boolean }> = [];
    let allOwned = true;
    for (const c of recipe.components) {
      if (!skippedSelf && c === defId) {
        skippedSelf = true;
        continue;
      }
      const cdef = defById(c);
      if (!cdef) continue;
      const have = (pool.get(c) || 0) > 0;
      if (have) pool.set(c, (pool.get(c) || 0) - 1);
      else allOwned = false;
      partners.push({ def: cdef, owned: have });
    }
    const readyWithThis = allOwned && (basePool.get(defId) || 0) > 0;
    if (readyWithThis) {
      readyCount++;
      if (isSelfUpgrade) selfUpgradeReady = true;
    }
    entries.push({
      recipe,
      resultDef,
      partners,
      readyWithThis,
      isSelfUpgrade,
      ownedCopies: rawPool.get(defId) || 0,
      neededCopies: recipe.components.length,
    });
  }
  // Sort self-upgrades first so players spot "2× Self -> Result" immediately in tooltips.
  entries.sort((a, b) => Number(b.isSelfUpgrade) - Number(a.isSelfUpgrade) || Number(b.readyWithThis) - Number(a.readyWithThis));
  return { total: entries.length, readyCount, hasSelfUpgrade, selfUpgradeReady, entries };
}

function isGemUpgradeRecipe(recipe: Recipe): boolean {
  return recipe.components.length === 2 && recipe.components[0] === recipe.components[1] && gemInfo(recipe.components[0]) !== null;
}

function arePlacedAdjacent(a: PlacedItem, b: PlacedItem): boolean {
  const ca = cellsOf(a), cb = cellsOf(b);
  for (const p of ca) {
    for (const q of cb) {
      if (Math.abs(p.x - q.x) + Math.abs(p.y - q.y) === 1) return true;
    }
  }
  return false;
}

type BoardGemSource = { kind: "placed"; idx: number } | { kind: "socket"; idx: number; sockIdx: number };

/** Find a valid pair of identical gems on the board: two loose gems, two sockets
 *  in the same item, one loose + one socketed, or two sockets across adjacent items. */
function findBoardGemPair(placed: PlacedItem[], gemId: string): [BoardGemSource, BoardGemSource] | null {
  // 1. Two sockets in the same item (preferred: upgrades in-place inside that item).
  for (let i = 0; i < placed.length; i++) {
    const socks = placed[i].sockets || [];
    const hits: number[] = [];
    for (let s = 0; s < socks.length; s++) if (socks[s] === gemId) hits.push(s);
    if (hits.length >= 2) {
      return [{ kind: "socket", idx: i, sockIdx: hits[0] }, { kind: "socket", idx: i, sockIdx: hits[1] }];
    }
  }
  // 2. Two sockets across orthogonally adjacent items.
  const socketOwners: Array<{ idx: number; sockIdx: number }> = [];
  for (let i = 0; i < placed.length; i++) {
    const si = (placed[i].sockets || []).indexOf(gemId);
    if (si >= 0) socketOwners.push({ idx: i, sockIdx: si });
  }
  for (let a = 0; a < socketOwners.length; a++) {
    for (let b = a + 1; b < socketOwners.length; b++) {
      if (arePlacedAdjacent(placed[socketOwners[a].idx], placed[socketOwners[b].idx])) {
        return [
          { kind: "socket", idx: socketOwners[a].idx, sockIdx: socketOwners[a].sockIdx },
          { kind: "socket", idx: socketOwners[b].idx, sockIdx: socketOwners[b].sockIdx },
        ];
      }
    }
  }
  // 3. Two loose placed gems.
  const loose: number[] = [];
  for (let i = 0; i < placed.length; i++) if (placed[i].defId === gemId) loose.push(i);
  if (loose.length >= 2) return [{ kind: "placed", idx: loose[0] }, { kind: "placed", idx: loose[1] }];
  // 4. One socketed gem + one loose placed gem.
  if (socketOwners.length >= 1 && loose.length >= 1) {
    return [
      { kind: "socket", idx: socketOwners[0].idx, sockIdx: socketOwners[0].sockIdx },
      { kind: "placed", idx: loose[0] },
    ];
  }
  return null;
}

/** True when every component is PLACED on the board (stash doesn't count) — drives the combine prompt. */
export function placedRecipeReady(placed: PlacedItem[], recipe: Recipe): boolean {
  if (isGemUpgradeRecipe(recipe)) return findBoardGemPair(placed, recipe.components[0]) !== null;
  return canMerge([], placed, recipe);
}

/** All recipes whose components are currently all placed on the board. */
export function readyPlacedRecipes(placed: PlacedItem[]): Recipe[] {
  return RECIPES.filter((r) => placedRecipeReady(placed, r));
}

export function canMerge(stash: StashItem[], placed: PlacedItem[], recipe: Recipe): boolean {
  if (isGemUpgradeRecipe(recipe)) {
    const gemId = recipe.components[0];
    if (findBoardGemPair(placed, gemId)) return true;
    // Also allow stash + stash, stash + loose placed, or stash + socketed gem.
    let count = 0;
    for (const s of stash) if (s.defId === gemId) count++;
    for (const p of placed) {
      if (p.defId === gemId) count++;
      for (const g of p.sockets || []) if (g === gemId) count++;
    }
    return count >= 2;
  }
  const pool = new Map<string, number>();
  for (const it of [...stash, ...placed]) {
    pool.set(it.defId, (pool.get(it.defId) || 0) + 1);
  }
  for (const p of placed) {
    for (const g of p.sockets || []) {
      pool.set(g, (pool.get(g) || 0) + 1);
    }
  }
  for (const c of recipe.components) {
    const n = pool.get(c) || 0;
    if (n <= 0) return false;
    pool.set(c, n - 1);
  }
  return true;
}

// Returns { stash, placed, resultUid, resultDefId } or null when not mergeable.
// Consumes one instance per component (stash first, then placed; socketed gems
// on a consumed placed item return to the stash), never touches catalysts,
// and puts the result into the stash. For gem tier-up recipes where a socketed
// gem participates on the board, upgrades that socket in-place.
export function applyRecipe(stash: StashItem[], placed: PlacedItem[], recipe: Recipe, makeUid?: () => any): { stash: StashItem[]; placed: PlacedItem[]; resultUid: any; resultDefId: string } | null {
  if (!canMerge(stash, placed, recipe)) return null;
  const uidOf = makeUid || (() => "r" + Math.random().toString(36).slice(2, 9));
  const newStash = [...stash];
  const newPlaced = placed.map((p) => (p.sockets ? { ...p, sockets: [...p.sockets] } : { ...p }));
  if (isGemUpgradeRecipe(recipe)) {
    const gemId = recipe.components[0];
    const pair = findBoardGemPair(newPlaced, gemId);
    if (pair && pair[0].kind === "socket") {
      const [first, second] = pair;
      // Upgrade the first socket in-place so the stronger gem stays socketed.
      const hostSockets = [...(newPlaced[first.idx].sockets || [])];
      hostSockets[first.sockIdx] = recipe.result;
      if (second.kind === "socket" && second.idx === first.idx) {
        hostSockets.splice(second.sockIdx, 1);
        newPlaced[first.idx] = { ...newPlaced[first.idx], sockets: hostSockets };
      } else {
        newPlaced[first.idx] = { ...newPlaced[first.idx], sockets: hostSockets };
        if (second.kind === "socket") {
          const otherSocks = [...(newPlaced[second.idx].sockets || [])];
          otherSocks.splice(second.sockIdx, 1);
          newPlaced[second.idx] = { ...newPlaced[second.idx], sockets: otherSocks };
        } else {
          newPlaced.splice(second.idx, 1);
        }
      }
      return { stash: newStash, placed: newPlaced, resultUid: newPlaced[first.idx]?.uid ?? uidOf(), resultDefId: recipe.result };
    }
    // Consume two copies across stash -> loose placed -> any socketed gem.
    let needed = 2;
    for (let k = 0; k < 2; k++) {
      const si = newStash.findIndex((s) => s.defId === gemId);
      if (si >= 0) { newStash.splice(si, 1); needed--; continue; }
      const pi = newPlaced.findIndex((p) => p.defId === gemId);
      if (pi >= 0) { newPlaced.splice(pi, 1); needed--; continue; }
      const hostIdx = newPlaced.findIndex((p) => (p.sockets || []).includes(gemId));
      if (hostIdx >= 0) {
        const socks = [...(newPlaced[hostIdx].sockets || [])];
        socks.splice(socks.indexOf(gemId), 1);
        newPlaced[hostIdx] = { ...newPlaced[hostIdx], sockets: socks };
        needed--;
      }
    }
    if (needed > 0) return null;
    const resultUid = uidOf();
    newStash.push({ uid: resultUid, defId: recipe.result, rot: 0 });
    return { stash: newStash, placed: newPlaced, resultUid, resultDefId: recipe.result };
  }
  for (const comp of recipe.components) {
    const si = newStash.findIndex((s) => s.defId === comp);
    if (si >= 0) { newStash.splice(si, 1); continue; }
    const pi = newPlaced.findIndex((p) => p.defId === comp);
    if (pi >= 0) {
      const [item] = newPlaced.splice(pi, 1);
      for (const gemId of item.sockets || []) newStash.push({ uid: uidOf(), defId: gemId, rot: 0 });
      continue;
    }
    // Also allow consuming a socketed gem (e.g. ruby socketed in a weapon) for infusion recipes.
    const hostIdx = newPlaced.findIndex((p) => (p.sockets || []).includes(comp));
    if (hostIdx < 0) return null;
    const socks = [...(newPlaced[hostIdx].sockets || [])];
    socks.splice(socks.indexOf(comp), 1);
    newPlaced[hostIdx] = { ...newPlaced[hostIdx], sockets: socks };
  }
  const resultUid = uidOf();
  newStash.push({ uid: resultUid, defId: recipe.result, rot: 0 });
  return { stash: newStash, placed: newPlaced, resultUid, resultDefId: recipe.result };
}

// --- Enemy roster (round-tiered, Slime -> Demon Lord) -----------------------
// Each entry: id (stable, unique per variant since 2026-12-16 §8n), name,
// monogram (plain-text fallback badge shown when no licence-verified sprite
// exists — NO emoji icons in this slice), minRound (first round the entry's
// tier is available), attack label, optional `asset` (licence-verified PNG
// in public/assets/enemies/, see its README-license.txt), optional `poison`
// flag (only where thematic: spider/scorpion/wasp/snake family + demon-lord),
// optional `archetype` (variant family label), optional `pixelArt: true`
// (sprite is pixel art, upscaled nearest-neighbour; EnemyAvatar renders it
// pixelated), and optional per-variant stat flavour `hpMult` (0.95-1.1) /
// `dmgBonus` (-1..+1 flat damage) kept inside the tier's existing bands.
// `boss: true` entries are never in the normal pool. All variants reuse the
// ORIGINAL tier minRound values (1/3/5/6/7/8/9/10/11/12/14/15/17/19), so the
// current+previous-band pool semantics are unchanged — only the choice
// within each band is far wider (85 entries: 17 original + 68 variants/new).
//
// Tiering rule: the eligible pool is the CURRENT tier band plus the previous
// tier band (entries whose minRound is the latest tier reached at `round`
// or the tier before it), chosen uniformly. Early tiers therefore rotate
// out (slimes never appear at r17+), and every round divisible by 10
// overrides the pool with the Demon Lord boss (stronger each cycle).
// Orc Brute decision: orc-brute is the r10 NORMAL-pool entry; round 10 is
// also a boss round, so at r10 the boss override wins and orc-brute only
// actually appears from r11 (as part of the previous band) until rotated out.
export const MONSTER_ROSTER: MonsterEntry[] = [
  // Tier 1 — slimes (7). Variants added 2026-12-16 (§8n, monsters-packs.zip).
  { id: "slime",           name: "Green Slime",    monogram: "GS", minRound: 1,  attack: "Bite",         asset: "/assets/enemies/slime.png", archetype: "slime" },
  { id: "pink-slime",      name: "Pink Slime",     monogram: "PS", minRound: 1,  attack: "Bite",         asset: "/assets/enemies/pink-slime.png", archetype: "slime" },
  { id: "slime-fire",      name: "Fire Slime",     monogram: "SF", minRound: 1,  attack: "Flame Bite",   asset: "/assets/enemies/slime-fire.png", archetype: "slime" },
  { id: "slime-nature",    name: "Nature Slime",   monogram: "SN", minRound: 1,  attack: "Bite",         asset: "/assets/enemies/slime-nature.png", archetype: "slime" },
  { id: "slime-thunder",   name: "Thunder Slime",  monogram: "ST", minRound: 1,  attack: "Shock Bite",   asset: "/assets/enemies/slime-thunder.png", archetype: "slime" },
  { id: "slime-frost",     name: "Frost Slime",    monogram: "FR", minRound: 1,  attack: "Chill Bite",   asset: "/assets/enemies/slime-frost.png", archetype: "slime", pixelArt: true },
  { id: "slime-king",      name: "Slime King",     monogram: "KG", minRound: 1,  attack: "Jump Slam",    asset: "/assets/enemies/slime-king.png", archetype: "slime", pixelArt: true, hpMult: 1.1 },
  // Tier 3 — bats, mushrooms, small pests (10).
  { id: "cave-bat",        name: "Cave Bat",       monogram: "CB", minRound: 3,  attack: "Bite",         asset: "/assets/enemies/cave-bat.png", archetype: "bat" },
  { id: "bat-crimson",     name: "Crimson Bat",    monogram: "CR", minRound: 3,  attack: "Bite",         asset: "/assets/enemies/bat-crimson.png", archetype: "bat", pixelArt: true },
  { id: "bat-arcane",      name: "Arcane Bat",     monogram: "AB", minRound: 3,  attack: "Bite",         asset: "/assets/enemies/bat-arcane.png", archetype: "bat", pixelArt: true },
  { id: "mushroom",        name: "Walking Mushroom", monogram: "WM", minRound: 3, attack: "Spores",      asset: "/assets/enemies/mushroom.png", archetype: "mushroom" },
  { id: "mushroom-monster", name: "Mushroom Monster", monogram: "MM", minRound: 3, attack: "Spores",     asset: "/assets/enemies/mushroom-monster.png", archetype: "mushroom" },
  { id: "mushroom-toxic",  name: "Toxic Mushroom", monogram: "TM", minRound: 3,  attack: "Spores",       asset: "/assets/enemies/mushroom-toxic.png", archetype: "mushroom", pixelArt: true },
  { id: "cave-rat",        name: "Cave Rat",       monogram: "CT", minRound: 3,  attack: "Bite",         asset: "/assets/enemies/cave-rat.png", archetype: "rat", hpMult: 0.95 },
  { id: "sewer-rat",       name: "Sewer Rat",      monogram: "SW", minRound: 3,  attack: "Bite",         asset: "/assets/enemies/sewer-rat.png", archetype: "rat", pixelArt: true, hpMult: 0.95 },
  { id: "jellyfish",       name: "Jellyfish",      monogram: "JF", minRound: 3,  attack: "Sting",        asset: "/assets/enemies/jellyfish.png", archetype: "jellyfish" },
  { id: "giant-wasp",      name: "Giant Wasp",     monogram: "GW", minRound: 3,  attack: "Sting",        asset: "/assets/enemies/giant-wasp.png", archetype: "wasp", poison: true, hpMult: 0.95 },
  // Tier 5 — goblins (7).
  { id: "goblin",          name: "Goblin",         monogram: "GO", minRound: 5,  attack: "Slash",        asset: "/assets/enemies/goblin.png", archetype: "goblin" },
  { id: "goblin-swordfighter", name: "Goblin Swordfighter", monogram: "GF", minRound: 5, attack: "Slash", asset: "/assets/enemies/goblin-swordfighter.png", archetype: "goblin" },
  { id: "goblin-mint",     name: "Mint Goblin",    monogram: "GM", minRound: 5,  attack: "Slash",        asset: "/assets/enemies/goblin-mint.png", archetype: "goblin", pixelArt: true },
  { id: "goblin-pale",     name: "Pale Goblin",    monogram: "GP", minRound: 5,  attack: "Slash",        asset: "/assets/enemies/goblin-pale.png", archetype: "goblin", pixelArt: true },
  { id: "goblin-rose",     name: "Rose Goblin",    monogram: "GR", minRound: 5,  attack: "Slash",        asset: "/assets/enemies/goblin-rose.png", archetype: "goblin", pixelArt: true },
  { id: "goblin-dusk",     name: "Dusk Goblin",    monogram: "GD", minRound: 5,  attack: "Slash",        asset: "/assets/enemies/goblin-dusk.png", archetype: "goblin", pixelArt: true },
  { id: "goblin-rogue",    name: "Rogue Goblin",   monogram: "GU", minRound: 5,  attack: "Stab",         asset: "/assets/enemies/goblin-rogue.png", archetype: "goblin", pixelArt: true },
  // Tier 6 — beasts (2).
  { id: "wild-boar",       name: "Wild Boar",      monogram: "WB", minRound: 6,  attack: "Bite",         asset: "/assets/enemies/wild-boar.png", archetype: "boar" },
  { id: "horned-rabbit",   name: "Horned Rabbit",  monogram: "HR", minRound: 6,  attack: "Gore",         asset: "/assets/enemies/horned-rabbit.png", archetype: "boar" },
  // Tier 7 — undead (5).
  { id: "skeleton",        name: "Skeleton",       monogram: "SK", minRound: 7,  attack: "Slash",        asset: "/assets/enemies/skeleton.png", archetype: "skeleton" },
  { id: "skeleton-frost",  name: "Frost Skeleton", monogram: "FK", minRound: 7,  attack: "Chill Slash",  asset: "/assets/enemies/skeleton-frost.png", archetype: "skeleton", pixelArt: true },
  { id: "skeleton-toxic",  name: "Toxic Skeleton", monogram: "TK", minRound: 7,  attack: "Slash",        asset: "/assets/enemies/skeleton-toxic.png", archetype: "skeleton", pixelArt: true },
  { id: "zombie",          name: "Zombie",         monogram: "ZB", minRound: 7,  attack: "Claw Swipe",   asset: "/assets/enemies/zombie.png", archetype: "undead", pixelArt: true },
  { id: "mummy",           name: "Mummy",          monogram: "MU", minRound: 7,  attack: "Claws",        asset: "/assets/enemies/mummy.png", archetype: "undead" },
  // Tier 8 — crawlers (8).
  { id: "giant-spider",    name: "Giant Spider",   monogram: "SP", minRound: 8,  attack: "Sting",        asset: "/assets/enemies/giant-spider.png", archetype: "spider", poison: true },
  { id: "cave-spider",     name: "Cave Spider",    monogram: "CP", minRound: 8,  attack: "Sting",        asset: "/assets/enemies/cave-spider.png", archetype: "spider", pixelArt: true, poison: true },
  { id: "scorpion",        name: "Scorpion",       monogram: "SC", minRound: 8,  attack: "Sting",        asset: "/assets/enemies/scorpion.png", archetype: "spider", poison: true },
  { id: "basilisk",        name: "Basilisk",       monogram: "BA", minRound: 8,  attack: "Bite",         asset: "/assets/enemies/basilisk.png", archetype: "basilisk" },
  { id: "cave-beetle",     name: "Cave Beetle",    monogram: "BT", minRound: 8,  attack: "Horn Charge",  asset: "/assets/enemies/cave-beetle.png", archetype: "beetle", pixelArt: true, hpMult: 0.95 },
  { id: "beetle-crimson",  name: "Crimson Beetle", monogram: "BC", minRound: 8,  attack: "Horn Charge",  asset: "/assets/enemies/beetle-crimson.png", archetype: "beetle", pixelArt: true, hpMult: 0.95 },
  { id: "mimic",           name: "Mimic",          monogram: "MI", minRound: 8,  attack: "Bite",         asset: "/assets/enemies/mimic.png", archetype: "mimic", hpMult: 1.05 },
  { id: "mimic-pocket",    name: "Pocket Mimic",   monogram: "PM", minRound: 8,  attack: "Bite",         asset: "/assets/enemies/mimic-pocket.png", archetype: "mimic", pixelArt: true },
  // Tier 9 — beasts and serpents (8).
  { id: "dire-wolf",       name: "Dire Wolf",      monogram: "DW", minRound: 9,  attack: "Bite",         asset: "/assets/enemies/dire-wolf.png", archetype: "wolf" },
  { id: "wolf-ember",      name: "Ember Wolf",     monogram: "EW", minRound: 9,  attack: "Flame Bite",   asset: "/assets/enemies/wolf-ember.png", archetype: "wolf", pixelArt: true },
  { id: "wolf-azure",      name: "Azure Wolf",     monogram: "AW", minRound: 9,  attack: "Bite",         asset: "/assets/enemies/wolf-azure.png", archetype: "wolf", pixelArt: true },
  { id: "wolf-crimson",    name: "Crimson Wolf",   monogram: "CW", minRound: 9,  attack: "Bite",         asset: "/assets/enemies/wolf-crimson.png", archetype: "wolf", pixelArt: true },
  { id: "wolf-venom",      name: "Venom Wolf",     monogram: "VW", minRound: 9,  attack: "Bite",         asset: "/assets/enemies/wolf-venom.png", archetype: "wolf", pixelArt: true },
  { id: "harpy",           name: "Harpy",          monogram: "HP", minRound: 9,  attack: "Talons",       asset: "/assets/enemies/harpy.png", archetype: "harpy" },
  { id: "cave-snake",      name: "Cave Snake",     monogram: "CN", minRound: 9,  attack: "Strike",       asset: "/assets/enemies/cave-snake.png", archetype: "snake", pixelArt: true },
  { id: "snake-toxic",     name: "Toxic Snake",    monogram: "TS", minRound: 9,  attack: "Strike",       asset: "/assets/enemies/snake-toxic.png", archetype: "snake", pixelArt: true, poison: true },
  // Tier 10 — orc band (2).
  { id: "orc-brute",       name: "Orc Brute",      monogram: "OB", minRound: 10, attack: "Smash",        asset: "/assets/enemies/orc-brute.png", archetype: "orc", pixelArt: true },
  { id: "ogre-crimson",    name: "Crimson Ogre",   monogram: "OC", minRound: 10, attack: "Smash",        asset: "/assets/enemies/ogre-crimson.png", archetype: "orc", pixelArt: true, hpMult: 1.05, dmgBonus: 1 },
  // Tier 11 — stone brutes (4).
  { id: "troll",           name: "Troll",          monogram: "TR", minRound: 11, attack: "Smash",        asset: "/assets/enemies/troll.png", archetype: "troll" },
  { id: "minos",           name: "Minos",          monogram: "MN", minRound: 11, attack: "Gore",         asset: "/assets/enemies/minos.png", archetype: "troll", hpMult: 1.05, dmgBonus: 1 },
  { id: "gargoyle",        name: "Gargoyle",       monogram: "GA", minRound: 11, attack: "Claws",        asset: "/assets/enemies/gargoyle.png", archetype: "troll", hpMult: 1.05 },
  { id: "stone-golem",     name: "Stone Golem",    monogram: "SG", minRound: 11, attack: "Ground Pound", asset: "/assets/enemies/stone-golem.png", archetype: "troll", pixelArt: true, hpMult: 1.05 },
  // Tier 12 — oni band (8).
  { id: "oni",             name: "Oni",            monogram: "ON", minRound: 12, attack: "Claws",        asset: "/assets/enemies/oni.png", archetype: "oni", pixelArt: true },
  { id: "oni-jade",        name: "Jade Oni",       monogram: "OJ", minRound: 12, attack: "Axe Slash",    asset: "/assets/enemies/oni-jade.png", archetype: "oni", pixelArt: true },
  { id: "oni-violet",      name: "Violet Oni",     monogram: "OV", minRound: 12, attack: "Axe Slash",    asset: "/assets/enemies/oni-violet.png", archetype: "oni", pixelArt: true },
  { id: "oni-umber",       name: "Umber Oni",      monogram: "OU", minRound: 12, attack: "Axe Slash",    asset: "/assets/enemies/oni-umber.png", archetype: "oni", pixelArt: true },
  { id: "tengu",           name: "Tengu",          monogram: "TG", minRound: 12, attack: "Talons",       asset: "/assets/enemies/tengu.png", archetype: "oni" },
  { id: "reaper",          name: "Reaper",         monogram: "RP", minRound: 12, attack: "Reap",         asset: "/assets/enemies/reaper.png", archetype: "oni", dmgBonus: 1 },
  { id: "imp",             name: "Imp",            monogram: "IM", minRound: 12, attack: "Fireball",     asset: "/assets/enemies/imp.png", archetype: "oni", pixelArt: true, hpMult: 0.95 },
  { id: "fire-wisp",       name: "Fire Wisp",      monogram: "FW", minRound: 12, attack: "Flame Burst",  asset: "/assets/enemies/fire-wisp.png", archetype: "oni", pixelArt: true, hpMult: 0.95, dmgBonus: 1 },
  // Tier 14 — elites (10).
  { id: "dark-knight",     name: "Dark Knight",    monogram: "DK", minRound: 14, attack: "Slash",        asset: "/assets/enemies/dark-knight.png", archetype: "knight" },
  { id: "knight-azure",    name: "Azure Knight",   monogram: "KA", minRound: 14, attack: "Slash",        asset: "/assets/enemies/knight-azure.png", archetype: "knight", pixelArt: true },
  { id: "knight-gold",     name: "Golden Knight",  monogram: "KG", minRound: 14, attack: "Slash",        asset: "/assets/enemies/knight-gold.png", archetype: "knight", pixelArt: true },
  { id: "knight-jade",     name: "Jade Knight",    monogram: "KJ", minRound: 14, attack: "Slash",        asset: "/assets/enemies/knight-jade.png", archetype: "knight", pixelArt: true },
  { id: "knight-void",     name: "Void Knight",    monogram: "KV", minRound: 14, attack: "Slash",        asset: "/assets/enemies/knight-void.png", archetype: "knight", pixelArt: true },
  { id: "gorgon",          name: "Gorgon",         monogram: "GG", minRound: 14, attack: "Bite",         asset: "/assets/enemies/gorgon.png", archetype: "gorgon", dmgBonus: 1 },
  { id: "lich",            name: "Lich",           monogram: "LI", minRound: 14, attack: "Soul Skull",   asset: "/assets/enemies/lich.png", archetype: "lich", pixelArt: true, hpMult: 1.05, dmgBonus: 1 },
  { id: "cultist",         name: "Cultist",        monogram: "CU", minRound: 14, attack: "Shadow Orb",   asset: "/assets/enemies/cultist.png", archetype: "cultist", pixelArt: true, dmgBonus: 1 },
  { id: "floating-eye",    name: "Floating Eye",   monogram: "FE", minRound: 14, attack: "Laser",        asset: "/assets/enemies/floating-eye.png", archetype: "eye", pixelArt: true },
  { id: "eye-arcane",      name: "Arcane Eye",     monogram: "AE", minRound: 14, attack: "Laser",        asset: "/assets/enemies/eye-arcane.png", archetype: "eye", pixelArt: true },
  // Tier 15 — young dragons and serpents (7).
  { id: "dragon-whelp",    name: "Dragon Whelp",   monogram: "WH", minRound: 15, attack: "Flame Breath", asset: "/assets/enemies/dragon-whelp.png", archetype: "dragon" },
  { id: "cockatrice",      name: "Cockatrice",     monogram: "CK", minRound: 15, attack: "Peck",         asset: "/assets/enemies/cockatrice.png", archetype: "dragon" },
  { id: "salamander",      name: "Salamander",     monogram: "SA", minRound: 15, attack: "Flame Breath", asset: "/assets/enemies/salamander.png", archetype: "dragon", dmgBonus: 1 },
  { id: "serpent-venom",   name: "Venom Serpent",  monogram: "SV", minRound: 15, attack: "Bite",         asset: "/assets/enemies/serpent-venom.png", archetype: "serpent", pixelArt: true, hpMult: 0.95 },
  { id: "serpent-rose",    name: "Rose Serpent",   monogram: "RS", minRound: 15, attack: "Bite",         asset: "/assets/enemies/serpent-rose.png", archetype: "serpent", pixelArt: true, hpMult: 0.95 },
  { id: "serpent-lime",    name: "Lime Serpent",   monogram: "SL", minRound: 15, attack: "Bite",         asset: "/assets/enemies/serpent-lime.png", archetype: "serpent", pixelArt: true, hpMult: 0.95 },
  { id: "serpent-azure",   name: "Azure Serpent",  monogram: "SZ", minRound: 15, attack: "Bite",         asset: "/assets/enemies/serpent-azure.png", archetype: "serpent", pixelArt: true, hpMult: 0.95 },
  // Tier 17 — spirits (4).
  { id: "young-dragon",    name: "Young Dragon",   monogram: "YD", minRound: 17, attack: "Flame Breath", asset: "/assets/enemies/young-dragon.png", archetype: "dragon" },
  { id: "will-o-wisp",     name: "Will-o-Wisp",    monogram: "WW", minRound: 17, attack: "Wisp Flame",   asset: "/assets/enemies/will-o-wisp.png", archetype: "spirit" },
  { id: "ghost-frost",     name: "Frost Phantom",  monogram: "FP", minRound: 17, attack: "Chill Touch",  asset: "/assets/enemies/ghost-frost.png", archetype: "spirit", pixelArt: true },
  { id: "ghost-arcane",    name: "Arcane Phantom", monogram: "AP", minRound: 17, attack: "Soul Touch",   asset: "/assets/enemies/ghost-arcane.png", archetype: "spirit", pixelArt: true },
  // Tier 19 — ancients (2).
  { id: "ancient-dragon",  name: "Ancient Dragon", monogram: "AD", minRound: 19, attack: "Flame Breath", asset: "/assets/enemies/ancient-dragon.png", archetype: "dragon" },
  { id: "djinn",           name: "Djinn",          monogram: "DJ", minRound: 19, attack: "Gale Blast",   asset: "/assets/enemies/djinn.png", archetype: "djinn", hpMult: 1.05, dmgBonus: 1 },
  // Boss (never in the normal pool; every round divisible by 10).
  { id: "demon-lord",      name: "Demon Lord",     monogram: "DL", minRound: 10, attack: "Flame Breath", asset: "/assets/enemies/demon-lord.png", poison: true, boss: true, archetype: "demon-lord" },
];
export const MONSTER_BY_ID = (id: string): MonsterEntry => MONSTER_ROSTER.find((m) => m.id === id) as MonsterEntry;
const BOSS_ROUND_STEP = 10;

export function monsterPoolForRound(round: number): MonsterEntry[] {
  const normal = MONSTER_ROSTER.filter((m) => !m.boss && m.minRound <= round);
  if (!normal.length) return MONSTER_ROSTER.filter((m) => !m.boss && m.minRound <= 1);
  const tierRounds = [...new Set(normal.map((m) => m.minRound))].sort((a, b) => b - a);
  const allowed = new Set(tierRounds.slice(0, 2)); // current + previous tier band
  return normal.filter((m) => allowed.has(m.minRound));
}

// rng defaults to Math.random (solo behaviour unchanged); live 1v1 passes a
// seeded stream so each player generates their own monster reproducibly from
// the shared round tier (round 15 own seeded demon-lord: entry is forced, but
// hp/flat rolls still come from the stream).
export function makeMonster(round: number, rng: () => number = Math.random): CombatantDef {
  const roll = typeof rng === "function" ? rng : Math.random;
  const r = Math.max(1, round | 0);
  const isBossRound = r % BOSS_ROUND_STEP === 0;
  const cycle = Math.floor(r / BOSS_ROUND_STEP);
  let entry;
  if (isBossRound) {
    entry = MONSTER_BY_ID("demon-lord");
  } else {
    const pool = monsterPoolForRound(r);
    entry = pool[Math.floor(roll() * pool.length)];
  }
  // Per-variant stat flavour (§8n): hpMult 0.95-1.1 and dmgBonus -1..+1 keep
  // every variant inside its tier's existing HP/damage bands; past round 18,
  // Endless scaling ramps HP, damage, block, and Empower so late runs stay tense.
  const endlessRounds = Math.max(0, r - 18);
  const flat0 = 2 + Math.floor(r * 1.1) + Math.floor(roll() * 3) + (entry.dmgBonus || 0) + Math.floor(endlessRounds * 1.4);
  const baseHp = (playerMaxHpForRound(r) * 0.92 + Math.floor(roll() * 6)) * (entry.hpMult || 1);
  const hp0 = Math.round(baseHp * (1 + endlessRounds * 0.14));
  // Boss scaling on top of the round formulas: tougher each cycle.
  const flat = isBossRound ? flat0 + 2 + cycle * 2 : flat0;
  const maxHp = isBossRound ? Math.round(hp0 * 1.45) + cycle * 20 : hp0;
  const name = isBossRound && cycle > 1 ? `${entry.name} ${cycle}` : entry.name;

  // Archetype tactical kits: give each monster family a distinct combat
  // identity so the Next Opponent preview rewards counter-building.
  const tier = r >= 17 ? 3 : r >= 11 ? 2 : r >= 6 ? 1 : 0;
  const idLower = entry.id.toLowerCase();
  const arch = (entry.archetype || "").toLowerCase();

  let cooldown = Math.max(0.85, 1.6 - r * 0.05);
  let crit = 0;
  let poison = entry.poison ? 1 : 0;
  let cold = 0;
  let startBlock = endlessRounds * 4;
  const supports: Record<string, any> = {
    shield: 0, gemshield: 0, carrot: 0, potion: 0,
    shieldBlock: 0, gemshieldBlock: 0, carrotRegen: 0, potionHeal: 0,
    regenStacks: 0, empowerStacks: Math.floor(endlessRounds / 3),
    heatStacks: 0, spikesStacks: 0, vampirismStacks: 0,
    resistStacks: 0, dodgeStacks: 0,
    totalDamageReduction: 0, totalCritResist: 0, totalBlockChance: 0,
    triggers: [], auras: [],
  };
  const triggers: TriggerInstance[] = [];
  const traits: string[] = [];

  if (isBossRound) {
    poison = 1 + cycle;
    crit = Math.min(0.4, 0.16 + cycle * 0.04);
    startBlock += 12 + cycle * 14;
    supports.heatStacks += 2 + cycle;
    supports.vampirismStacks += 1 + cycle;
    const bossBlock = 8 + cycle * 6;
    triggers.push({ trigger: "onTick", interval: 3.5, block: bossBlock, internalCooldown: 3.5, uid: "boss-block", defId: "shield", label: "Infernal Ward", icon: "" });
    traits.push(`Poison +${poison}`, `Heat +${supports.heatStacks}`, `+${bossBlock} Block/3.5s`, "Lifesteal");
  } else if (arch === "snake" || arch === "serpent" || arch === "spider" || arch === "scorpion" || /toxic|venom|poison|nature/.test(idLower)) {
    poison = Math.max(poison, 1 + Math.floor(tier / 2));
    supports.resistStacks += tier;
    traits.push(`Poison +${poison}/hit`);
    if (tier > 0) traits.push(`Resist +${tier}`);
  } else if (/frost|ice|cold|azure/.test(idLower)) {
    cold = 1 + Math.floor(tier / 2);
    supports.dodgeStacks += Math.max(1, tier);
    traits.push(`Cold +${cold}/hit`, `Dodge +${supports.dodgeStacks}`);
  } else if (arch === "knight" || arch === "troll" || arch === "orc" || /golem|gargoyle|beetle|minos/.test(idLower)) {
    startBlock += 6 + r * 2;
    const tickBlock = 4 + tier * 4;
    triggers.push({ trigger: "onTick", interval: 3, block: tickBlock, internalCooldown: 3, uid: "monster-block", defId: "shield", label: "Iron Guard", icon: "" });
    supports.totalDamageReduction = +(0.06 + tier * 0.04).toFixed(2);
    if (/golem|gargoyle|minos|beetle/.test(idLower)) {
      supports.spikesStacks += Math.max(1, tier);
      traits.push(`+${tickBlock} Block/3s`, `Spikes +${supports.spikesStacks}`);
    } else {
      traits.push(`+${tickBlock} Block/3s`, `${Math.round(supports.totalDamageReduction * 100)}% DR`);
    }
  } else if (arch === "lich" || arch === "cultist" || /bat|reaper|zombie|mummy|crimson/.test(idLower)) {
    supports.vampirismStacks += 1 + tier;
    supports.regenStacks += Math.max(1, tier);
    traits.push(`Lifesteal +${supports.vampirismStacks}`, `Regen +${supports.regenStacks}`);
  } else if (arch === "dragon" || arch === "oni" || arch === "djinn" || /ember|fire|imp|wisp/.test(idLower)) {
    crit = +(0.1 + tier * 0.05).toFixed(2);
    supports.heatStacks += 1 + tier;
    triggers.push({ trigger: "onHit", heat: 1, internalCooldown: 1.8, uid: "monster-heat", defId: "flame", label: "Blazing Ramp", icon: "" });
    traits.push("Heat Ramp", `${Math.round(crit * 100)}% Crit`);
  } else if (arch === "spirit" || arch === "harpy" || arch === "eye" || arch === "wolf" || arch === "gorgon" || /ghost|rat/.test(idLower)) {
    cooldown = Math.max(0.75, +(cooldown * 0.9).toFixed(2));
    crit = +(0.08 + tier * 0.04).toFixed(2);
    supports.dodgeStacks += 1 + Math.floor(tier / 2);
    traits.push("Swift", `${Math.round(crit * 100)}% Crit`, `Dodge +${supports.dodgeStacks}`);
  } else if (tier >= 1) {
    supports.regenStacks += Math.max(1, Math.floor(tier / 2));
    traits.push(`Regen +${supports.regenStacks}`);
  }

  if (endlessRounds > 0) {
    traits.push(`Endless +${endlessRounds}`);
  }

  return {
    kind: "monster",
    enemyId: entry.id,
    boss: isBossRound,
    icon: entry.monogram,
    asset: entry.asset || null,
    pixelArt: !!entry.pixelArt,
    archetype: entry.archetype || null,
    monogram: entry.monogram,
    trait: traits.length ? traits.join(" · ") : null,
    name,
    maxHp,
    block: startBlock,
    weapons: [{
      label: entry.attack, icon: "",
      damage: flat,
      damageMin: Math.max(1, flat - 1), damageMax: flat + 1,
      accuracy: 90, staminaCost: 1, sockets: 0, ranged: false,
      cooldown,
      poison,
      cold,
      crit,
    }],
    supports,
    triggers,
    placed: [],
  };
}

// Convert a placed backpack (player or ghost) into battle-ready weapons/supports.
export function combatantFromPlaced(placed: PlacedItem[], { name, icon, maxHp, asset, monogram }: { name: string; icon?: string; maxHp: number; asset?: string | null; monogram?: string }): CombatantDef {
  const supports = resolveSupports(placed);
  return {
    kind: "ghost",
    name, icon, maxHp,
    asset: asset || null,
    monogram: monogram || icon || null,
    block: supports.bagStartBlock || 0,
    maxStamina: 5 + (supports.bagMaxStamina || 0),
    buffs: supports.bagStartMana ? { mana: supports.bagStartMana } : undefined,
    weapons: placedWeapons(placed).map((p) => {
      const def = defById(p.defId), s = weaponStats(placed, p);
      return { uid: p.uid, id: def.id, tags: def.tags || [], label: def.name, icon: def.icon, asset: def.asset || null, damage: s.damage, damageMin: s.damageMin, damageMax: s.damageMax, accuracy: s.accuracy, staminaCost: s.staminaCost, sockets: s.sockets, socketedGems: s.socketedGems, ranged: s.ranged, cooldown: s.cooldown, poison: s.poison, cold: s.coldOnHit, crit: s.crit };
    }),
    supports,
    hasFood: placed.some((p) => (defById(p.defId).tags || []).includes("food")),
    // Per-item trigger instances (uid-keyed) for the battle trigger engine.
    triggers: triggerInstancesForPlaced(placed),
    placed,
  };
}

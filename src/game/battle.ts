// Symmetrical auto-battle engine.
// A battle is a plain mutable object advanced by tickBattle() every TICK seconds.
// Both sides (player + monster/ghost) use the same combatant shape, so ghost
// battles need no special casing. React reads this object each tick to render.
//
// Trigger engine (REFRAME Step 2): per-item trigger instances live on each
// side (`side.triggers`, built from `triggerInstancesForPlaced` in items.js),
// each with its own ICD (`readyAt`, in battle elapsed seconds) and chance roll.
//   onAttack      — after stamina is paid, before the accuracy roll (bonus
//                   damage from ctx.bonusDamage joins that attack if it hits)
//   onHit         — after accuracy success AND the shield Block-chance roll
//                   (a negated/missed hit never procs onHit poison/mana/etc.)
//   onCrit        — after the crit is confirmed (post Crit-Resist roll)
//   onHeal        — after an actual heal lands
//   onEat         — when a Food item's battle effect fires: banana/platter
//                   poison application, or a Regen tick from food
//   onPoisonTick  — when poison ticks on that combatant
//   onBattleStart — once at battle creation (potion overheal -> Block)
//   onTick        — scheduled every `interval` seconds (shield/gem Block,
//                   crystal/spellbook Mana); the interval is the schedule
// Every proc logs provenance: `✨ <item> procs (<trigger>): <effect>`.
// Every non-tick trigger descriptor carries an `internalCooldown` (seconds)
// that caps proc chains: while `elapsed < readyAt` the instance cannot fire.
import { PLAYER_MAX_HP, TICK, FULLNESS_MAX, combatantFromPlaced } from "./items.ts";
import { mulberry32 } from "./rng.ts";
import { effectForWeapon } from "./effects.ts";

export { TICK };

// ---------- Battle types ----------
import type { CombatantDef, PlacedItem, TriggerInstance } from "./items.ts";

export type SideKey = "player" | "enemy";
export interface BattleWeapon {
  key: any; id: string | null; tags: string[]; label: string; icon: string; asset: string | null;
  damage: number; damageMin: number; damageMax: number; accuracy: number; staminaCost: number;
  sockets: number; socketedGems: string[]; ranged: boolean; cooldown: number;
  poison: number; cold: number; crit: number; timer: number; maxTimer?: number;
}
export interface BattleTrigger extends TriggerInstance {
  instanceId: string; nextAt: number; readyAt: number; fired: number;
}
export interface BattleSide {
  name: string; icon: string | undefined; hp: number; maxHp: number; block: number;
  stamina: number; maxStamina: number; staminaRegen: number;
  buffs: Record<string, number>; debuffs: Record<string, number>; status: Record<string, number>;
  fatigue: number; blockChance: number; weapons: BattleWeapon[];
  supports: Record<string, any>; triggers: BattleTrigger[];
  supportTimers: Record<string, number>; regenTimer: number; placed: any[]; hasFood: boolean;
}
export interface AttackEvent {
  id: number; side: SideKey; key: any; icon: string; label: string; asset: string | null;
  wid: string | null; tags: string[]; dmg: number; crit: boolean;
  miss?: boolean; blocked?: boolean; effectKind: string; effectElement: string; createdAt: number;
}
export interface TriggerCtx {
  weaponKey?: any; weapon?: any; bonusDamage?: number; uid?: any;
  healed?: number; poison?: number; sourceLabel?: string;
  [key: string]: any;
}
export interface Battle {
  player: BattleSide; enemy: BattleSide;
  elapsed: number; poisonTimer: number; fatigueTimer: number; nightfallLogged: boolean;
  speed: number; paused: boolean;
  logs: Array<{ msg: string; cls: string }>; floaters: any[]; attacks: AttackEvent[];
  nextFloaterId: number; flash: any; over: boolean; result: string | null;
  seed: number | null; rng: () => number;
  [key: string]: any;
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

// Default attack when a combatant placed NO weapon. Deliberate deviation:
// the Backpack Battles wiki has no bare-hands attack — weapons are the only
// damage source there (https://backpackbattles.wiki.gg/wiki/Weapon), so a
// weaponless build never attacks. Here a weak punch keeps a battle (e.g.
// round 1 before anything is bought/placed) from being completely idle.
// Weaker than the cheapest real weapon (Rule Breaker dagger: 2–3 dmg/0.6s),
// melee (blunt: triggers Spikes, can be shield-blocked), no crit/sockets.
export const DEFAULT_ATTACK = {
  id: "bare-hands", label: "Bare Hands", icon: "", asset: "/assets/items/brass-knuckles.png",
  tags: ["weapon", "blunt"],
  damage: 1, damageMin: 1, damageMax: 2,
  accuracy: 90, staminaCost: 1, sockets: 0, socketedGems: [],
  ranged: false, cooldown: 1.4, poison: 0, cold: 0, crit: 0,
};

// Injectable battle RNG (live 1v1 determinism): when a battle is created with
// {seed}, b.rng is a mulberry32 stream stored on the battle, and EVERY random
// roll on the battle path (damage, accuracy, crit, crit-resist, shield
// block-chance, trigger chances, floater jitter) draws from it, so the same
// seed + same builds + same engine produce a byte-identical hp trace on both
// clients. Without a seed, b.rng is Math.random and solo behaviour is exactly
// as before (same call sites, same order).
const battleRng = (b?: Battle | null): (() => number) => (b && typeof b.rng === "function" ? b.rng : Math.random);

// Legacy fallback: hand-built combatant defs (e.g. monsters) may carry only
// aggregate `supports` numbers with no trigger instances. Synthesize the
// equivalent instances so old shapes keep working through the same engine.
function legacyTriggers(def: CombatantDef): any[] {
  const s = def.supports || {};
  const out: any[] = [];
  const shieldBlock = s.shieldBlock ?? (s.shield ? s.shield * 4 : 0);
  const gemBlock = s.gemshieldBlock ?? (s.gemshield ? s.gemshield * 8 : 0);
  const potionHeal = s.potionHeal ?? (s.potion ? s.potion * 8 : 0);
  if (shieldBlock > 0) out.push({ trigger: "onTick", interval: s.shieldInterval ?? 2.5, block: shieldBlock, internalCooldown: s.shieldInterval ?? 2.5, uid: "legacy-shield", defId: "shield", label: "Aegis Tower Shield", icon: "" });
  if (gemBlock > 0) out.push({ trigger: "onTick", interval: s.gemshieldInterval ?? 3, block: gemBlock, internalCooldown: s.gemshieldInterval ?? 3, uid: "legacy-gemshield", defId: "gemshield", label: "Seirei Gem Aegis", icon: "" });
  if (potionHeal > 0) out.push({ trigger: "onBattleStart", heal: potionHeal, overhealToBlock: true, internalCooldown: 9999, uid: "legacy-potion", defId: "potion", label: "Moonlight Elixir", icon: "" });
  return out;
}

function makeSide(def: CombatantDef, isPlayer: boolean): BattleSide {
  const rawWeapons = def.weapons && def.weapons.length
    ? def.weapons
    : [{ ...DEFAULT_ATTACK, uid: `${isPlayer ? "p" : "e"}-barehands` }];
  const weapons = rawWeapons.map((w, i) => ({
    key: w.uid ?? `${isPlayer ? "p" : "e"}${i}`,
    id: w.id || null, tags: w.tags || [],
    label: w.label, icon: w.icon, asset: w.asset || null,
    damage: w.damage,
    damageMin: w.damageMin ?? w.damage ?? 0,
    damageMax: w.damageMax ?? w.damage ?? 0,
    accuracy: w.accuracy ?? 100,
    staminaCost: w.staminaCost ?? 0,
    sockets: w.sockets ?? 0,
    socketedGems: w.socketedGems || [],
    ranged: !!w.ranged,
    cooldown: w.cooldown, poison: w.poison || 0, cold: w.cold || 0, crit: w.crit || 0,
    timer: w.cooldown,
    maxTimer: w.cooldown,
  }));
  const s = def.supports || { shield: 0, gemshield: 0, carrot: 0, potion: 0 };
  const maxStamina = def.maxStamina ?? 5;
  // Initial stacks come from resolved supports data (generic totals first,
  // legacy per-def keys as fallback) plus explicit def overrides.
  const buffs = {
    empower: 0, heat: 0, luck: 0,
    regen: s.regenStacks ?? s.carrotRegen ?? (s.carrot ? s.carrot * 1 : 0),
    spikes: 0, vampirism: 0, mana: 0, fullness: 0,
    ...(def.buffs || {}),
  };
  const debuffs = {
    blind: 0, cold: 0,
    poison: def.poison ?? 0,
    ...(def.debuffs || {}),
  };
  const status = {
    damageReduction: s.totalDamageReduction ?? s.gemshieldDamageReduction ?? 0,
    critResist: s.totalCritResist ?? s.gemshieldCritResist ?? 0,
    blockChance: s.totalBlockChance ?? s.shieldBlockChance ?? (s.shield ? s.shield * 0.3 : 0),
    ...(def.status || {}),
  };
  if (typeof def.blockChance === "number") status.blockChance = def.blockChance;
  const rawTriggers = Array.isArray(def.triggers) ? def.triggers : legacyTriggers(def);
  const triggers = rawTriggers.map((t, i) => ({
    ...t,
    instanceId: t.instanceId ?? `${t.uid}:${i}`,
    nextAt: t.trigger === "onTick" ? (t.interval || 1) : 0,
    readyAt: 0,
    fired: 0,
  }));
  return {
    name: def.name, icon: def.icon,
    hp: def.maxHp, maxHp: def.maxHp,
    block: def.block ?? 0,
    stamina: def.stamina ?? maxStamina,
    maxStamina,
    staminaRegen: def.staminaRegen ?? 1,
    buffs, debuffs, status,
    fatigue: def.fatigue ?? 0,
    blockChance: status.blockChance,
    weapons,
    supports: s,
    triggers,
    // Kept for shape compatibility with earlier saves/tests; the trigger
    // engine's per-instance schedules supersede these aggregate timers.
    supportTimers: {
      shield: s.shieldInterval ?? 2.5,
      gemshield: s.gemshieldInterval ?? 3,
    },
    regenTimer: 2,
    placed: def.placed || [],
    // Food-effect firing (banana/platter poison, food Regen ticks) only
    // counts for sides that actually placed food items.
    hasFood: def.hasFood ?? (def.placed || []).some((p) => {
      const d = (def.placedDefs || []).find((x: any) => x.id === p.defId);
      return d ? (d.tags || []).includes("food") : ["banana", "carrot", "fruitplatter"].includes(p.defId);
    }),
  };
}

function log(b: Battle, msg: string, cls = ""): void {
  b.logs.push({ msg, cls });
  if (b.logs.length > 70) b.logs.shift();
}
function floater(b: Battle, side: SideKey, text: string, cls: string, meta?: { crit?: boolean; amount?: number }): void {
  const rng = battleRng(b);
  b.floaters.push({
    id: b.nextFloaterId++,
    text, cls, side,
    crit: !!meta?.crit,
    amount: meta?.amount ?? 0,
    left: side === "player" ? 5 + rng() * 18 : 72 + rng() * 20,
    top: side === "player" ? 58 + rng() * 14 : 58 + rng() * 14,
    createdAt: Date.now(),
  });
}
const otherSide = (side: SideKey): SideKey => (side === "player" ? "enemy" : "player");

// Heal without dispatching onHeal (trigger effects use this so a heal proc
// cannot recursively re-fire onHeal chains; ICDs cap the rest). With
// overhealToBlock, any excess over max HP becomes Block (potion rule).
function healInternal(b: Battle, sideKey: SideKey, amount: number, { silent = false, overhealToBlock = false }: { silent?: boolean; overhealToBlock?: boolean } = {}): { healed: number; excess: number } {
  const s = b[sideKey];
  const healed = Math.min(amount, Math.max(0, s.maxHp - s.hp));
  const excess = overhealToBlock ? Math.max(0, amount - healed) : 0;
  if (healed <= 0 && excess <= 0) return { healed: 0, excess: 0 };
  s.hp += healed;
  s.block += excess;
  if (healed > 0) floater(b, sideKey, "+" + healed, "heal");
  if (healed > 0 && !silent)
    log(b, `${sideKey === "player" ? "✨ You heal" : `✨ ${s.name} heals`} ${healed} HP.`, "good");
  return { healed, excess };
}
function heal(b: Battle, sideKey: SideKey, amount: number, silent = false): number {
  const { healed } = healInternal(b, sideKey, amount, { silent });
  if (healed > 0) fireTriggers(b, sideKey, "onHeal", { healed });
  return healed;
}

// Fullness: +1 per Food-effect firing (cap FULLNESS_MAX), and each new stack
// grants +1 Block (so a maxed food build gains at most 20 Block this way).
// Firing onEat triggers is part of the same event.
function incrementFullness(b: Battle, sideKey: SideKey, sourceLabel: string): boolean {
  const s = b[sideKey];
  if ((s.buffs.fullness || 0) >= FULLNESS_MAX) return false;
  s.buffs.fullness += 1;
  s.block += 1;
  log(b, `${s.name} Fullness +1 (${s.buffs.fullness}) — +1 Block via ${sourceLabel}.`, "info");
  fireTriggers(b, sideKey, "onEat", { sourceLabel });
  return true;
}
function registerFoodEffect(b: Battle, sideKey: SideKey, sourceLabel: string): void {
  const s = b[sideKey];
  if (!s.hasFood) return;
  incrementFullness(b, sideKey, sourceLabel);
}

// Apply one trigger instance's effects. Returns a short effect description
// for the provenance log, or null when the instance cannot fire right now
// (unaffordable mana cost / nothing to do) — in which case no ICD is spent.
function applyTriggerEffect(b: Battle, sideKey: SideKey, inst: BattleTrigger, ctx: TriggerCtx): string | { desc: string; directDamage: number } | null {
  const s = b[sideKey];
  const d = b[otherSide(sideKey)];
  const parts = [];
  if (inst.manaCost) {
    if ((s.buffs.mana || 0) < inst.manaCost) return null;
    s.buffs.mana -= inst.manaCost;
    const bonus = (inst.bonusPerMana || 0) * inst.manaCost;
    ctx.bonusDamage = (ctx.bonusDamage || 0) + bonus;
    parts.push(`spend ${inst.manaCost} Mana, +${bonus} bonus damage`);
  }
  if (inst.mana) {
    s.buffs.mana = (s.buffs.mana || 0) + inst.mana;
    parts.push(`+${inst.mana} Mana (now ${s.buffs.mana})`);
  }
  if (inst.block) {
    s.block += inst.block;
    parts.push(`+${inst.block} Block`);
  }
  if (inst.heal) {
    const { healed, excess } = healInternal(b, sideKey, inst.heal, { silent: true, overhealToBlock: !!inst.overhealToBlock });
    if (healed > 0) parts.push(`heal ${healed} HP`);
    if (excess > 0) parts.push(`overheal +${excess} Block`);
    if (healed <= 0 && excess <= 0 && !inst.overhealToBlock) return parts.length ? parts.join("; ") : null;
  }
  if (inst.poison) {
    d.debuffs.poison = (d.debuffs.poison || 0) + inst.poison;
    parts.push(`+${inst.poison} Poison on ${d.name}`);
  }
  if (inst.cold) {
    d.debuffs.cold = (d.debuffs.cold || 0) + inst.cold;
    parts.push(`+${inst.cold} Cold on ${d.name}`);
  }
  if (inst.regen) { s.buffs.regen = (s.buffs.regen || 0) + inst.regen; parts.push(`+${inst.regen} Regen`); }
  if (inst.empower) { s.buffs.empower = (s.buffs.empower || 0) + inst.empower; parts.push(`+${inst.empower} Empower`); }
  if (inst.heat) { s.buffs.heat = (s.buffs.heat || 0) + inst.heat; parts.push(`+${inst.heat} Heat`); }
  if (inst.luck) { s.buffs.luck = (s.buffs.luck || 0) + inst.luck; parts.push(`+${inst.luck} Luck`); }
  if (inst.vampirism) { s.buffs.vampirism = (s.buffs.vampirism || 0) + inst.vampirism; parts.push(`+${inst.vampirism} Vampirism`); }
  if (inst.spikes) { s.buffs.spikes = (s.buffs.spikes || 0) + inst.spikes; parts.push(`+${inst.spikes} Spikes`); }
  if (inst.damage) {
    // Direct effect damage follows the normal pipeline against the opponent.
    parts.push(`effect damage ${inst.damage}`);
    return { desc: parts.join("; "), directDamage: inst.damage };
  }
  return parts.length ? parts.join("; ") : null;
}

// Generic dispatcher. Weapon-scoped triggers (onAttack/onHit/onCrit) only
// fire for the instance owned by the attacking weapon (ctx.weaponKey).
// Chance and per-instance ICD gate every proc; a successful proc logs
// provenance: `✨ <item> procs (<trigger>): <effect>`.
export function fireTriggers(b: Battle, sideKey: SideKey, triggerName: string, ctx: TriggerCtx = {}): TriggerCtx {
  const s = b[sideKey];
  if (!s || s.hp <= 0) return ctx;
  const weaponScoped = triggerName === "onAttack" || triggerName === "onHit" || triggerName === "onCrit";
  for (const inst of s.triggers || []) {
    if (inst.trigger !== triggerName) continue;
    if (weaponScoped && ctx.weaponKey != null && String(inst.uid) !== String(ctx.weaponKey)) continue;
    if (!weaponScoped && ctx.uid != null && String(inst.uid) !== String(ctx.uid)) continue;
    if (b.elapsed < (inst.readyAt || 0) - 1e-9) continue;
    if (battleRng(b)() >= (inst.chance ?? 1)) continue;
    const applied = applyTriggerEffect(b, sideKey, inst, ctx);
    if (!applied) continue;
    const desc = typeof applied === "string" ? applied : applied.desc;
    inst.readyAt = b.elapsed + (inst.internalCooldown || 0);
    inst.fired += 1;
    log(b, `✨ ${inst.label} procs (${triggerName}): ${desc}.`, sideKey === "player" ? "good" : "bad");
    if (typeof applied === "object" && applied.directDamage) {
      damage(b, sideKey, applied.directDamage, null);
    }
  }
  return ctx;
}

// Returns actual HP damage dealt (after Block + Damage Reduction).
function damage(b: Battle, atkSide: SideKey, amount: number, weapon: BattleWeapon | null, isCrit = false): number {
  const defSide = otherSide(atkSide);
  const d = b[defSide];
  let remaining = amount;
  if (d.block > 0 && remaining > 0) {
    const blocked = Math.min(d.block, remaining);
    d.block -= blocked; remaining -= blocked;
    if (blocked) log(b, `${d.name}'s block absorbs ${blocked}.`, "info");
  }
  if (remaining > 0) {
    const dr = clamp(d.status?.damageReduction || 0, 0, 0.9);
    if (dr > 0) {
      const after = Math.ceil(remaining * (1 - dr));
      const reduced = remaining - after;
      remaining = after;
      if (reduced >= 1) log(b, `Damage Reduction absorbs ${reduced} (${d.name}).`, "info");
    }
  }
  let dealt = 0;
  if (remaining > 0) {
    dealt = remaining;
    d.hp -= remaining;
    floater(b, defSide, "-" + remaining, "dmg", { crit: isCrit, amount: remaining });
  }
  const atk = b[atkSide];
  const who = atkSide === "player" ? "You" : atk.name;
  log(b, `${who} hit ${d.name} for ${amount}.`, atkSide === "player" ? "good" : "bad");
  if (weapon && weapon.poison > 0) {
    d.debuffs.poison += weapon.poison;
    log(b, `Poison +${weapon.poison} on ${d.name}.`, atkSide === "player" ? "good" : "bad");
    // Banana/platter poison is a Food effect firing -> Fullness + onEat.
    registerFoodEffect(b, atkSide, `${weapon.label}'s poison`);
  }
  return dealt;
}

function effCooldown(atk: BattleSide, w: BattleWeapon): number {
  const factor = clamp(1 + ((atk.buffs.heat || 0) - (atk.debuffs.cold || 0)) * 0.02, 0.1, 10);
  return w.cooldown / factor;
}

function sideTick(b: Battle, atkSide: SideKey, dt: number): void {
  const atk = b[atkSide];
  if (atk.hp <= 0) return;
  const defSide = otherSide(atkSide);
  const def = b[defSide];
  if (def.hp <= 0) return;

  atk.stamina = Math.min(atk.maxStamina, atk.stamina + atk.staminaRegen * dt);

  // Scheduled self-aura ticks (shield/gem Block, crystal/spellbook Mana):
  // each onTick instance fires when its own schedule comes due.
  for (const inst of atk.triggers || []) {
    if (inst.trigger !== "onTick") continue;
    if (b.elapsed >= inst.nextAt - 1e-9) {
      fireTriggers(b, atkSide, "onTick", { uid: inst.uid });
      inst.nextAt = b.elapsed + (inst.interval || 1);
    }
  }

  // Regen buff: heal `regen` stacks every 2s. The tick itself is the food
  // effect (carrot/platter) when the owner placed food: it dispatches
  // onEat (+ Fullness) and, when HP is actually restored, onHeal.
  atk.regenTimer -= dt;
  if (atk.regenTimer <= 1e-6) {
    atk.regenTimer = 2;
    if ((atk.buffs.regen || 0) > 0) {
      const healed = healInternal(b, atkSide, atk.buffs.regen).healed;
      registerFoodEffect(b, atkSide, "Regen tick (Food)");
      if (healed > 0) fireTriggers(b, atkSide, "onHeal", { healed });
    }
  }

  for (const w of atk.weapons) {
    w.timer -= dt;
    if (w.timer > 0) continue;
    const effCD = effCooldown(atk, w);
    const cost = w.staminaCost || 0;
    if (atk.stamina < cost) {
      w.timer = effCD;
      w.maxTimer = effCD;
      const msg = `${atk.name}'s ${w.label} fizzles (no stamina)`;
      const last = b.logs[b.logs.length - 1];
      if (!last || last.msg !== msg) log(b, msg, "info");
      continue;
    }
    atk.stamina -= cost;
    w.timer = effCD;
    w.maxTimer = effCD;
    b.flash = { side: atkSide, key: w.key, at: Date.now() };

    // onAttack: stamina-paid attempt (staff mana payoff adds bonus damage
    // to this attack if it goes on to hit).
    const atkCtx = { weaponKey: w.key, weapon: w, bonusDamage: 0 };
    fireTriggers(b, atkSide, "onAttack", atkCtx);
    const eff = effectForWeapon(w);
    const effectKind = eff.kind, effectElement = eff.element;

    // Accuracy roll. A miss procs no onHit/onCrit.
    const hitChance = clamp((w.accuracy ?? 100) + (atk.buffs.luck || 0) * 5 - (def.debuffs.blind || 0) * 5, 0, 100);
    const isHit = battleRng(b)() * 100 < hitChance;
    if (!isHit) {
      b.attacks.push({
        id: b.nextFloaterId++, side: atkSide, key: w.key, icon: w.icon, label: w.label, asset: w.asset || null,
        wid: w.id || null, tags: w.tags || [], // for UI sound mapping (sounds.js)
        dmg: 0, crit: false, miss: true, effectKind, effectElement, createdAt: Date.now(),
      });
      log(b, `${atk.name}'s ${w.label} misses ${def.name}.`, atkSide === "player" ? "good" : "bad");
      continue;
    }

    const lo = Math.min(w.damageMin ?? w.damage ?? 0, w.damageMax ?? w.damage ?? 0);
    const hi = Math.max(w.damageMin ?? w.damage ?? 0, w.damageMax ?? w.damage ?? 0);
    let dmg = lo + Math.floor(battleRng(b)() * (hi - lo + 1)) + (atk.buffs.empower || 0) + (atkCtx.bonusDamage || 0);
    let crit = battleRng(b)() < (w.crit || 0);
    if (crit) {
      const resist = clamp(def.status?.critResist || 0, 0, 1);
      if (battleRng(b)() < resist) {
        crit = false;
        log(b, `crit resisted — ${def.name} shrugs off the critical hit!`, "info");
      } else {
        dmg *= 2;
      }
    }
    if (crit) fireTriggers(b, atkSide, "onCrit", { weaponKey: w.key, weapon: w, bonusDamage: 0 });

    // Shield Block chance: negates the weapon hit entirely (no poison, no
    // onHit procs — the hit never landed).
    const blockChance = clamp(Math.max(def.status?.blockChance || 0, def.blockChance || 0), 0, 1);
    if (blockChance > 0 && battleRng(b)() < blockChance) {
      b.attacks.push({
        id: b.nextFloaterId++, side: atkSide, key: w.key, icon: w.icon, label: w.label, asset: w.asset || null,
        wid: w.id || null, tags: w.tags || [], // for UI sound mapping (sounds.js)
        dmg, crit, blocked: true, effectKind, effectElement, createdAt: Date.now(),
      });
      log(b, `${def.name}'s shield blocks the hit!`, "info");
      continue;
    }

    b.attacks.push({
      id: b.nextFloaterId++, side: atkSide, key: w.key, icon: w.icon, label: w.label, asset: w.asset || null,
      wid: w.id || null, tags: w.tags || [], // for UI sound mapping (sounds.js)
      dmg, crit, effectKind, effectElement, createdAt: Date.now(),
    });
    if (crit) log(b, `Critical hit!`, "good");
    const dealt = damage(b, atkSide, dmg, w, crit);

    // onHit: the hit landed (wand mana, searing poison, socketed sapphire
    // Cold from its synthetic instance; a hand-built weapon.cold with no
    // sapphire instance still applies Cold here).
    if ((w.cold || 0) > 0 && !(atk.triggers || []).some((t) => t.trigger === "onHit" && t.cold && String(t.uid) === String(w.key))) {
      def.debuffs.cold = (def.debuffs.cold || 0) + w.cold;
      log(b, `❄Cold +${w.cold} on ${def.name}.`, atkSide === "player" ? "good" : "bad");
    }
    fireTriggers(b, atkSide, "onHit", { weaponKey: w.key, weapon: w, dealt });

    if (dealt > 0) {
      if ((atk.buffs.vampirism || 0) > 0) {
        heal(b, atkSide, Math.min(atk.buffs.vampirism, dealt), true);
      }
      if ((def.buffs.spikes || 0) > 0 && !w.ranged) {
        const spike = Math.min(def.buffs.spikes, dealt);
        atk.hp -= spike;
        floater(b, atkSide, "-" + spike, "dmg", { amount: spike });
        log(b, `${def.name}'s Spikes deal ${spike} back to ${atk.name}.`, atkSide === "player" ? "bad" : "good");
      }
    }
    if (def.hp <= 0 || atk.hp <= 0) return;
  }
}

// opts: {seed} — when present (number or string-hashable uint32), the battle
// runs on a mulberry32 stream stored as b.rng with b.seed recorded, so two
// clients with the same seed + builds replay byte-identically (hp trace).
// Without a seed, b.rng is Math.random (solo behaviour unchanged).
export function createBattle(playerPlaced: PlacedItem[], opponentDef: CombatantDef, opts: { seed?: number | null } = {}): Battle {
  const playerDef = combatantFromPlaced(playerPlaced, {
    name: "You", icon: "", maxHp: PLAYER_MAX_HP,
  });
  const seed = opts && opts.seed != null ? opts.seed >>> 0 : null;
  const b: Battle = {
    player: makeSide(playerDef, true),
    enemy: makeSide(opponentDef, false),
    elapsed: 0, poisonTimer: 2, fatigueTimer: 1, nightfallLogged: false,
    speed: 1, paused: false,
    logs: [], floaters: [], attacks: [], nextFloaterId: 1,
    flash: null, over: false, result: null,
    seed,
    rng: seed != null ? mulberry32(seed) : Math.random,
  };
  log(b, `Battle vs ${b.enemy.name} (${b.enemy.maxHp} HP) begins!`, "info");
  for (const [sideKey, side] of ([["player", b.player], ["enemy", b.enemy]] as Array<[SideKey, BattleSide]>)) {
    if (side.weapons[0]?.id === DEFAULT_ATTACK.id) {
      log(b, `${sideKey === "player" ? "You have" : `${side.name} has`} no weapon — fighting bare-handed (${DEFAULT_ATTACK.icon} ${DEFAULT_ATTACK.damageMin}–${DEFAULT_ATTACK.damageMax} dmg every ${DEFAULT_ATTACK.cooldown}s).`, "info");
    }
  }
  // onBattleStart triggers (potion overheal -> Block) for both sides.
  fireTriggers(b, "player", "onBattleStart", {});
  fireTriggers(b, "enemy", "onBattleStart", {});
  return b;
}

export function tickBattle(b?: Battle | null): string | null {
  if (!b || b.over) return b?.result ?? null;
  if (b.paused) return null;
  const now = Date.now();
  b.attacks = b.attacks.filter((a) => now - a.createdAt < 900);
  b.floaters = b.floaters.filter((f) => now - f.createdAt < 1400);
  for (let s = 0; s < b.speed; s++) {
    b.elapsed += TICK;
    if (b.elapsed >= 17 - 1e-6 && !b.nightfallLogged) {
      b.nightfallLogged = true;
      log(b, "Nightfall — fatigue sets in…", "info");
    }
    sideTick(b, "player", TICK);
    if (b.enemy.hp > 0) sideTick(b, "enemy", TICK);

    // Poison: ticks for `poison` stacks every 2s, stacks never decay,
    // bypasses Block and Damage Reduction (direct HP). The poisoned
    // combatant's onPoisonTick triggers fire on each tick.
    b.poisonTimer -= TICK;
    if (b.poisonTimer <= 1e-6) {
      b.poisonTimer = 2;
      for (const side of ["enemy", "player"] as SideKey[]) {
        const c = b[side];
        const d = c.debuffs.poison || 0;
        if (d > 0 && c.hp > 0) {
          c.hp -= d;
          floater(b, side, "-" + d, "poison");
          log(b, `☠Poison deals ${d} to ${c.name}.`, side === "enemy" ? "good" : "bad");
          fireTriggers(b, side, "onPoisonTick", { poison: d });
        }
      }
    }

    // Fatigue: from 17s (nightfall), every 1s each side's counter grows
    // (counter + floor(counter/10) + 1 before 60s, /5 after) and deals that
    // much direct damage (bypasses Block/DR).
    b.fatigueTimer -= TICK;
    if (b.fatigueTimer <= 1e-6) {
      b.fatigueTimer = 1;
      if (b.elapsed >= 17 - 1e-6) {
        const divisor = b.elapsed >= 60 - 1e-6 ? 5 : 10;
        for (const side of ["player", "enemy"] as SideKey[]) {
          const c = b[side];
          if (c.hp <= 0) continue;
          c.fatigue = c.fatigue + Math.floor(c.fatigue / divisor) + 1;
          c.hp -= c.fatigue;
          floater(b, side, "-" + c.fatigue, "fatigue");
          log(b, `Fatigue deals ${c.fatigue} to ${c.name}.`, side === "enemy" ? "good" : "bad");
        }
      }
    }
    if (b.enemy.hp <= 0 || b.player.hp <= 0 || b.elapsed >= 90 - 1e-6) break;
  }
  if (b.enemy.hp <= 0 || b.player.hp <= 0 || b.elapsed >= 90 - 1e-6) {
    b.over = true;
    const timeout = b.enemy.hp > 0 && b.player.hp > 0;
    b.result = timeout
      ? (b.player.hp / b.player.maxHp >= b.enemy.hp / b.enemy.maxHp ? "win" : "loss")
      : (b.enemy.hp <= 0 && b.player.hp <= 0 ? "loss"
        : b.enemy.hp <= 0 ? "win" : "loss");
    return b.result;
  }
  return null;
}

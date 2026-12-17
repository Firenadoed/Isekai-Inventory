// Pure attack-effect mapping: weapon identity -> sprite-sheet preset.
// Headless-testable (no DOM, no React). Sheets live in public/assets/effects/
// (licences in public/assets/effects/README-license.txt, read in-zip).
// All strips are single horizontal rows; the overlay animates them with CSS
// steps() background-position. For projectile-like kinds `sheet` travels
// source->target (looping); for melee kinds `sheet` IS the impact burst shown
// at the target. `impact` is the on-arrival burst, `crit` the crit variant.

const S = (name: string): string => `/assets/effects/${name}`;

const CRIT = {
  steel: { sheet: S("steel-crit-burst.png"), frames: 10, frameW: 64, frameH: 64, durationMs: 830, filter: "" },
  ember: { sheet: S("ember-crit-burst.png"), frames: 10, frameW: 64, frameH: 64, durationMs: 830, filter: "" },
  shock: { sheet: S("shock-crit-burst.png"), frames: 10, frameW: 64, frameH: 64, durationMs: 830, filter: "" },
  venom: { sheet: S("venom-crit-burst.png"), frames: 10, frameW: 64, frameH: 64, durationMs: 830, filter: "" },
};

const ICE_FILTER = "hue-rotate(185deg) saturate(1.6) brightness(1.05)";

// Per-element attack trail colours (moved from AttackEffects.jsx TRAIL_COLOR
// so the SVG fallback line and the Three.js particle trail share one map and
// cannot drift). `poison` is kept as an alias of `venom` for legacy events.
export const TRAIL_COLORS = {
  fire: "#FF9A3C", ice: "#7FD8FF", lightning: "#FFE14D", arcane: "#C77DFF",
  venom: "#7FE05B", poison: "#7FE05B", steel: "#4DE8D8", heavy: "#4DE8D8",
};

export function trailColorForElement(element: string): string {
  return TRAIL_COLORS[element as keyof typeof TRAIL_COLORS] || TRAIL_COLORS.steel;
}

// Shared projectile travel-life math: base 360ms at x1, scaling inversely
// with battle speed, floored at 120ms. Used by AttackEffects (CSS flight)
// and TrailRenderer (particle spawn window) so the two cannot drift.
export function travelMsForSpeed(speed = 1): number {
  const spd = Math.max(1, speed || 1);
  return Math.max(120, Math.round(360 / spd));
}

export interface Clip {
  sheet: string | null;
  frames: number;
  frameW: number;
  frameH: number;
  durationMs: number;
  filter: string;
}
export interface EffectPreset extends Clip {
  presetKey?: string;
  kind: string;
  element: string;
  mode: string;
  loop?: boolean;
  trailColor?: string;
  impact?: Clip;
  crit?: Clip;
}
export const EFFECT_PRESETS: Record<string, EffectPreset> = {
  slash: {
    kind: "slash", element: "steel", mode: "impact",
    sheet: S("slash.png"), frames: 8, frameW: 80, frameH: 64, durationMs: 411, filter: "",
    impact: { sheet: S("slash-hit.png"), frames: 6, frameW: 80, frameH: 64, durationMs: 330, filter: "" },
    crit: CRIT.steel,
  },
  slashHeavy: {
    kind: "slash", element: "heavy", mode: "impact",
    sheet: S("swing-steel.png"), frames: 12, frameW: 64, frameH: 64, durationMs: 600, filter: "",
    impact: { sheet: S("steel-hit-spark.png"), frames: 8, frameW: 64, frameH: 64, durationMs: 660, filter: "" },
    crit: CRIT.steel,
  },
  fire: {
    kind: "fire", element: "fire", mode: "projectile",
    sheet: S("fireball.png"), frames: 6, frameW: 32, frameH: 32, durationMs: 500, filter: "", loop: true,
    impact: { sheet: S("fire-explosion.png"), frames: 8, frameW: 64, frameH: 64, durationMs: 570, filter: "" },
    crit: CRIT.ember,
  },
  fireMelee: {
    kind: "fire", element: "fire", mode: "impact",
    sheet: S("cleave-fire.png"), frames: 12, frameW: 64, frameH: 64, durationMs: 600, filter: "",
    impact: { sheet: S("ember-hit-spark.png"), frames: 8, frameW: 64, frameH: 64, durationMs: 660, filter: "" },
    crit: CRIT.ember,
  },
  ice: {
    kind: "ice", element: "ice", mode: "projectile",
    sheet: S("fireball-spark.png"), frames: 6, frameW: 48, frameH: 32, durationMs: 500, filter: ICE_FILTER, loop: true,
    impact: { sheet: S("explosion-spark.png"), frames: 10, frameW: 48, frameH: 48, durationMs: 830, filter: ICE_FILTER },
    crit: { ...CRIT.steel, filter: ICE_FILTER },
  },
  lightning: {
    kind: "lightning", element: "lightning", mode: "impact",
    sheet: S("lightning-bolt.png"), frames: 8, frameW: 32, frameH: 64, durationMs: 660, filter: "",
    impact: { sheet: S("shock-hit-spark.png"), frames: 8, frameW: 64, frameH: 64, durationMs: 660, filter: "" },
    crit: CRIT.shock,
  },
  arcane: {
    kind: "arcane", element: "arcane", mode: "projectile",
    sheet: S("fireball-spark.png"), frames: 6, frameW: 48, frameH: 32, durationMs: 500,
    filter: "hue-rotate(255deg) saturate(1.3)", loop: true,
    impact: { sheet: S("arcane-circle.png"), frames: 16, frameW: 64, frameH: 64, durationMs: 800, filter: "" },
    crit: CRIT.shock,
  },
  ranged: {
    kind: "ranged", element: "steel", mode: "projectile",
    sheet: null, frames: 0, frameW: 0, frameH: 0, durationMs: 0, filter: "", loop: true,
    impact: { sheet: S("steel-hit-spark.png"), frames: 8, frameW: 64, frameH: 64, durationMs: 660, filter: "" },
    crit: CRIT.steel,
  },
  rangedFire: {
    kind: "ranged", element: "fire", mode: "projectile",
    sheet: S("fire-projectile.png"), frames: 8, frameW: 64, frameH: 64, durationMs: 660, filter: "", loop: true,
    impact: { sheet: S("ember-hit-spark.png"), frames: 8, frameW: 64, frameH: 64, durationMs: 660, filter: "" },
    crit: CRIT.ember,
  },
  blunt: {
    kind: "blunt", element: "steel", mode: "impact",
    sheet: S("steel-impact-ring.png"), frames: 8, frameW: 64, frameH: 64, durationMs: 660, filter: "",
    impact: { sheet: S("steel-hit-spark.png"), frames: 8, frameW: 64, frameH: 64, durationMs: 660, filter: "" },
    crit: CRIT.steel,
  },
  poison: {
    kind: "poison", element: "venom", mode: "impact",
    sheet: S("venom-slash.png"), frames: 8, frameW: 64, frameH: 64, durationMs: 660, filter: "",
    impact: { sheet: S("venom-hit-spark.png"), frames: 8, frameW: 64, frameH: 64, durationMs: 660, filter: "" },
    crit: CRIT.venom,
  },
};

// Every preset carries its own key + element trailColor so overlays and
// battle events preserve exact variants (e.g. fireMelee vs fire, slashHeavy vs slash).
for (const [key, preset] of Object.entries(EFFECT_PRESETS)) {
  preset.presetKey = key;
  preset.trailColor = trailColorForElement(preset.element);
}

// Blocked-hit spark (shield ring) used by the overlay for blocked events.
export const BLOCKED_EFFECT = {
  sheet: S("steel-impact-ring.png"), frames: 8, frameW: 64, frameH: 64, durationMs: 660, filter: "",
};

const FIRE_IDS = ["archstaff", "searing-pan", "staff-of-fire", "molten-dagger", "molten-greatsword",
  "burning-blade", "burning-sword", "burning-torch", "flame-whip", "magic-torch", "fire-brand",
  "firebrand-torch", "pyrebrand-torch", "ember-torch", "phoenix", "engetsu", "tōbiume", "tobiume"];
const FIRE_NAMES = ["ryūjin", "ryujin", "agni", "engetsu", "tobiume", "nintojo", "gae dearg", "searing", "flame", "pyrebrand", "firebrand"];
const ICE_IDS = ["frostbite", "ice-dragon", "snow-stick", "hyorinmaru"];
const ICE_NAMES = ["sode no shirayuki", "shirayuki", "hyorinmaru", "weisslogia", "frostbite", "frost", "ice dragon"];
const LIGHTNING_IDS = ["lightning-staff", "vajra"];
const LIGHTNING_NAMES = ["vajra", "lightning"];
const POISON_IDS = ["poison-dagger", "poison-spear", "murasame", "venomspike-spear"];

// weapon: def-like {id/name/tags/ranged/triggers?} or battle weapon
// {key,label,icon,asset,ranged,poison,cold,tags?,id?}. Deterministic.
export interface WeaponLike {
  id?: string | null;
  defId?: string | null;
  name?: string;
  label?: string;
  tags?: string[];
  ranged?: boolean;
  poison?: number;
  cold?: number;
}
export function effectForWeapon(weapon?: WeaponLike): EffectPreset {
  const w = weapon || {};
  const id = String(w.id || w.defId || "").toLowerCase();
  const name = String(w.name || w.label || "").toLowerCase();
  const combined = `${id} ${name}`;
  const tags = (w.tags || []).map((t) => String(t).toLowerCase());
  const has = (...xs: string[]): boolean => xs.some((x) => tags.includes(x));
  const isRanged = !!w.ranged || has("ranged") || /bow|crossbow|arrow|kunai|shuriken|boomerang|dart|sling|gandiva|yumi|sagittarius/.test(combined);
  const heavy = has("heavy") || /greatsword|claymore|halberd|scythe|axe|cleaver|odachi|nodachi|dragonslayer|zweihander|reaper|glave|glaive|lance/.test(combined);
  const blade = has("blade") || /sword|dagger|katana|blade|rapier|saber|knife|scythe|axe|cleaver|halberd|spear|muramasa|excalibur|kusanagi/.test(combined);
  const blunt = has("blunt") || /club|mace|hammer|mallet|maul|pan|broom|flail|knuckle|baton|frying|torch|shillelagh/.test(combined);
  const fireNamed = FIRE_IDS.includes(id)
    || FIRE_NAMES.some((n) => name.includes(n))
    || has("fire", "flame")
    || /fire|flame|burn|molten|ember|solar|sun|phoenix|inferno|pyre|magma|blaz|searing|cinder|ignis/.test(combined);
  const iceNamed = ICE_IDS.includes(id)
    || ICE_NAMES.some((n) => name.includes(n))
    || has("ice", "frost", "frozen")
    || /ice|frost|snow|chill|glaci|blizzard|winter|frozen|icicle|arctic|suicune/.test(combined);
  const lightningNamed = LIGHTNING_IDS.includes(id)
    || LIGHTNING_NAMES.some((n) => name.includes(n))
    || has("lightning", "electric")
    || /lightning|thunder|volt|storm|shock|mjolnir|spark|raiden|tempest|static/.test(combined);
  const poisonNamed = POISON_IDS.includes(id)
    || POISON_IDS.some((n) => name.includes(n))
    || has("poison", "venom")
    || /poison|venom|toxic|plague|viper|cobra|stinger|blight|acid|spores|bite/.test(combined);
  const arcaneNamed = has("arcane")
    || /wand|staff|rod|grimoire|orb|rune|mana|crystal|magic|spell|star|moon|scepter|cane|no tsue|exorcist|spirit|soul/.test(combined);

  if (iceNamed) return { ...EFFECT_PRESETS.ice };
  if (lightningNamed && !isRanged) return { ...EFFECT_PRESETS.lightning };
  if (poisonNamed) return { ...EFFECT_PRESETS.poison };
  if (fireNamed) {
    if (isRanged) return { ...EFFECT_PRESETS.rangedFire };
    return { ...(blunt || (blade && !arcaneNamed) ? EFFECT_PRESETS.fireMelee : EFFECT_PRESETS.fire) };
  }
  if (lightningNamed) return { ...EFFECT_PRESETS.lightning };
  if (arcaneNamed) return { ...EFFECT_PRESETS.arcane };
  if ((w.poison || 0) > 0) return { ...EFFECT_PRESETS.poison };
  if ((w.cold || 0) > 0) return { ...EFFECT_PRESETS.ice };
  if (isRanged) return { ...EFFECT_PRESETS.ranged };
  if (blunt) return { ...EFFECT_PRESETS.blunt };
  if (heavy && blade) return { ...EFFECT_PRESETS.slashHeavy };
  return { ...EFFECT_PRESETS.slash };
}

// Preset lookup for a battle attack event (preserves exact presetKey when present).
export function presetForEvent(ev?: { effectPreset?: string; effectKind?: string; effectElement?: string } | null): EffectPreset {
  const e = ev || {};
  if (e.effectPreset && EFFECT_PRESETS[e.effectPreset]) return { ...EFFECT_PRESETS[e.effectPreset] };
  if (e.effectKind === "ranged" && e.effectElement === "fire") return { ...EFFECT_PRESETS.rangedFire };
  if (e.effectKind === "slash" && e.effectElement === "heavy") return { ...EFFECT_PRESETS.slashHeavy };
  if (e.effectElement === "fire" && e.effectKind === "fire") {
    return { ...EFFECT_PRESETS.fire };
  }
  const key = e.effectKind && EFFECT_PRESETS[e.effectKind] ? e.effectKind : "slash";
  return { ...EFFECT_PRESETS[key] };
}

// All sheet paths referenced by presets (for asset-existence checks).
export function allEffectSheets(): string[] {
  const out = new Set<string>();
  for (const p of Object.values(EFFECT_PRESETS)) {
    if (p.sheet) out.add(p.sheet);
    if (p.impact?.sheet) out.add(p.impact.sheet);
    if (p.crit?.sheet) out.add(p.crit.sheet);
  }
  out.add(BLOCKED_EFFECT.sheet);
  return [...out].sort();
}

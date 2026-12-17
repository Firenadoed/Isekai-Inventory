// UI + battle sound effects (src/App.tsx plays these; the battle engine
// itself stays headless/deterministic — attack events just carry wid/tags).
//
// Packs in public/assets/sounds/ (see README-license.txt there):
//   kenney-rpg-audio / kenney-interface-sounds / kenney-impact-sounds /
//   kenney-digital-audio — CC0 by Kenney, no attribution required.
//   medieval-combat-sfx-free — CC BY 4.0 by heyheythere (credit required).

const RPG = "/assets/sounds/kenney-rpg-audio/Audio";
const IFACE = "/assets/sounds/kenney-interface-sounds/Audio";
const IMPACT = "/assets/sounds/kenney-impact-sounds/Audio";
const DIG = "/assets/sounds/kenney-digital-audio/Audio";
const MED = "/assets/sounds/medieval-combat-sfx-free";

const MUTE_KEY = "isekai-sound-muted";
let muted = false;
try { muted = typeof localStorage !== "undefined" && localStorage.getItem(MUTE_KEY) === "1"; } catch { /* private mode */ }
export const isSoundMuted = (): boolean => muted;
export function setSoundMuted(v: boolean): void {
  muted = !!v;
  try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch { /* ignore */ }
  applyMusicVolume();
}

// Per-channel volumes (settings-menu sliders), persisted. Effective gain =
// (muted ? 0 : master * channel). Defaults are 1 (no change vs legacy).
export type SoundChannel = "ui" | "battle" | "music";
export interface SoundVolumes { master: number; ui: number; battle: number; music: number }
const VOLUME_KEY = "isekai-sound-volumes";
const clamp01 = (v: unknown, fallback = 1): number => {
  const n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
  return Math.max(0, Math.min(1, n));
};
function loadVolumes(): SoundVolumes {
  const fallback: SoundVolumes = { master: 1, ui: 1, battle: 1, music: 1 };
  try {
    const raw = localStorage.getItem(VOLUME_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SoundVolumes>;
    return { master: clamp01(parsed.master), ui: clamp01(parsed.ui), battle: clamp01(parsed.battle), music: clamp01(parsed.music) };
  } catch { return fallback; }
}
let volumes: SoundVolumes = loadVolumes();
export const getSoundVolumes = (): SoundVolumes => ({ ...volumes });
export function setSoundVolumes(patch: Partial<SoundVolumes>): SoundVolumes {
  volumes = {
    master: clamp01(patch.master, volumes.master),
    ui: clamp01(patch.ui, volumes.ui),
    battle: clamp01(patch.battle, volumes.battle),
    music: clamp01(patch.music, volumes.music),
  };
  try { localStorage.setItem(VOLUME_KEY, JSON.stringify(volumes)); } catch { /* ignore */ }
  applyMusicVolume();
  return { ...volumes };
}

// Background music: seamless CC0 loop (see public/assets/music/README-license.txt).
// Browsers block autoplay, so it starts on the first user gesture and then
// loops forever at master*music volume (0 when muted). Automatically ducks
// softly during active combat so attack SFX sit cleanly on top without clashing.
const MUSIC_SRC = "/assets/music/heavenly-loop.ogg";
const MUSIC_BASE_VOLUME = 0.2;
const MUSIC_BATTLE_DUCK = 0.45;
let musicEl: HTMLAudioElement | null = null;
let musicStarted = false;
let musicDucked = false;
function applyMusicVolume(): void {
  if (!musicEl) return;
  const duck = musicDucked ? MUSIC_BATTLE_DUCK : 1;
  musicEl.volume = muted ? 0 : Math.max(0, Math.min(1, MUSIC_BASE_VOLUME * duck * volumes.master * volumes.music));
}
export function setMusicBattleDuck(inBattle: boolean): void {
  const next = !!inBattle;
  if (musicDucked === next) return;
  musicDucked = next;
  applyMusicVolume();
}
export function initMusic(): void {
  if (musicStarted || typeof window === "undefined") return;
  musicStarted = true;
  const start = (): void => {
    try {
      if (!musicEl) {
        musicEl = new Audio(MUSIC_SRC);
        musicEl.loop = true;
        musicEl.preload = "auto";
      }
      applyMusicVolume();
      void musicEl.play().catch(() => undefined);
    } catch { /* ignore */ }
    window.removeEventListener("pointerdown", start);
    window.removeEventListener("keydown", start);
  };
  window.addEventListener("pointerdown", start);
  window.addEventListener("keydown", start);
}

interface PlayOpts { volume?: number; rate?: number; throttleMs?: number; channel?: SoundChannel; priority?: boolean }

const lastPlayedAt = new Map<string, number>();
let lastBattleSwingAt = 0;
let lastBattleImpactAt = 0;
let activeBattleVoices = 0;
const MAX_BATTLE_VOICES = 4;

export function playSound(src: string, { volume = 0.35, rate = 1, throttleMs = 55, channel = "ui", priority = false }: PlayOpts = {}): void {
  if (muted || typeof window === "undefined" || typeof Audio === "undefined" || !src) return;
  const now = performance.now();
  if (now - (lastPlayedAt.get(src) || 0) < throttleMs) return;
  // Cap concurrent battle SFX voices so rapid multi-weapon / x4 fights never clip or distort.
  if (channel === "battle" && activeBattleVoices >= MAX_BATTLE_VOICES && !priority) return;
  lastPlayedAt.set(src, now);
  try {
    const a = new Audio(src);
    a.volume = Math.max(0, Math.min(0.85, volume * volumes.master * volumes[channel]));
    a.playbackRate = Math.max(0.5, Math.min(2, rate * (0.95 + Math.random() * 0.1)));
    if (channel === "battle") {
      activeBattleVoices++;
      let released = false;
      const release = (): void => {
        if (released) return;
        released = true;
        activeBattleVoices = Math.max(0, activeBattleVoices - 1);
      };
      a.addEventListener("ended", release, { once: true });
      a.addEventListener("error", release, { once: true });
      setTimeout(release, 1800);
    }
    const p = a.play();
    if (p && p.catch) p.catch(() => {}); // autoplay-policy rejections before first gesture are fine
  } catch { /* ignore */ }
}
function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)] || arr[0];
}

// Named UI/event sounds.
export const SFX = {
  buy: `${RPG}/handleCoins.ogg`,
  sell: `${RPG}/handleCoins2.ogg`,
  place: `${RPG}/bookPlace1.ogg`,
  pickup: `${RPG}/cloth2.ogg`,
  stash: `${RPG}/handleSmallLeather.ogg`,
  click: `${IFACE}/click_001.ogg`,
  tick: `${IFACE}/tick_001.ogg`,
  confirm: `${IFACE}/confirmation_001.ogg`,
  back: `${IFACE}/back_001.ogg`,
  socket: `${RPG}/metalClick.ogg`,
  unsocket: `${RPG}/metalLatch.ogg`,
  denied: `${IFACE}/back_001.ogg`,
  battleStart: `${MED}/siege/war_horn_01.ogg`,
  death: `${MED}/body/body_fall_01.ogg`,
  win: `${MED}/forge/anvil_strike_01.ogg`,
} as const;
export type SfxName = keyof typeof SFX;

export interface AttackEventLike {
  wid?: string | null;
  tags?: string[];
  label?: string;
  effectKind?: string;
  effectElement?: string;
  miss?: boolean;
  blocked?: boolean;
  crit?: boolean;
}

export function playSfx(name: SfxName, opts: PlayOpts = {}): void {
  const src = SFX[name];
  if (!src) return;
  const isBattle = name === "battleStart" || name === "death" || name === "win";
  const channel: SoundChannel = isBattle ? "battle" : "ui";
  const baseVol = name === "battleStart" ? 0.26 : isBattle ? 0.34 : 0.38;
  playSound(src, { volume: baseVol, channel, priority: isBattle, ...opts });
}

/** Prep countdown tick for the final 10 seconds; pitch/volume rise as time runs out. */
export function playCountdownTick(secondsLeft: number): void {
  const s = Math.floor(secondsLeft);
  if (s < 1 || s > 10) return;
  const urgency = (10 - s) / 9; // 0 at 10s left -> 1 at 1s left
  playSound(SFX.tick, { volume: 0.35 + 0.3 * urgency, rate: 1 + 0.45 * urgency, throttleMs: 0, channel: "ui" });
}

// Per-weapon attack sounds from an attack event ({wid, tags, effectKind,
// effectElement, label}). Returns {swing, impact} URL arrays (swings play at
// launch, impact on arrival; miss plays swing only, blocked swaps impact to a
// shield block, crit swaps impact to a clash/anvil in playAttackImpact).
export function attackSoundsFor(ev: AttackEventLike): { swing: string[]; impact: string[] } {
  const tags = ev?.tags || [];
  const has = (...ts: string[]): boolean => ts.some((t) => tags.includes(t));
  const id = String(ev?.wid || "").toLowerCase();
  const label = String(ev?.label || "").toLowerCase();
  const kind = ev?.effectKind || "";
  const el = ev?.effectElement || "";
  const name = `${id} ${label}`;
  const MEDS = (p: string): string => `${MED}/swings/${p}`;
  const MEDI = (p: string): string => `${MED}/impacts/${p}`;

  if (id === "bare-hands") {
    return { swing: [`${RPG}/cloth2.ogg`], impact: [`${MED}/impacts/punch_01.ogg`, `${IMPACT}/impactPunch_medium_002.ogg`] };
  }
  if (el === "fire" || has("fire", "flame")) {
    return { swing: [`${MED}/enchanted/fire_blade_swing.ogg`], impact: [MEDI("slash_flesh_01.ogg"), `${IMPACT}/impactGeneric_light_002.ogg`] };
  }
  if (el === "arcane" || has("arcane") || kind === "arcane") {
    return { swing: [`${DIG}/laser1.ogg`, `${DIG}/laser3.ogg`, `${DIG}/laser5.ogg`], impact: [`${IMPACT}/impactGeneric_light_001.ogg`] };
  }
  if (el === "lightning" || has("lightning", "electric")) {
    return { swing: [`${DIG}/laser2.ogg`, `${DIG}/laser7.ogg`], impact: [`${MED}/impacts/hit_plate_01.ogg`] };
  }
  if (el === "ice" || has("ice", "frost", "frozen")) {
    return { swing: [`${MED}/clashes/blade_scrape_01.ogg`], impact: [`${IMPACT}/impactGlass_medium_001.ogg`, `${IMPACT}/impactGlass_light_002.ogg`] };
  }
  const isBow = has("ranged") && /bow|arrow|gandiva|sagittarius|yumi/.test(name);
  if (isBow || kind === "ranged") {
    return { swing: [`${MED}/bows/bow_release_01.ogg`, `${MED}/bows/bow_draw_01.ogg`], impact: [`${MED}/bows/arrow_hit_flesh_01.ogg`] };
  }
  if (/axe|cleaver|scythe|halberd|reaper/.test(name)) {
    return { swing: [MEDS("axe_swing_01.ogg")], impact: [MEDI("blunt_hit_01.ogg"), MEDI("slash_flesh_01.ogg")] };
  }
  if (/dagger|kunai|knife|toothpick|fang|tanto/.test(name)) {
    return { swing: [MEDS("dagger_swing_01.ogg")], impact: [MEDI("stab_flesh_01.ogg")] };
  }
  if (has("blunt") || /club|mace|hammer|pan|mallet/.test(name)) {
    return { swing: [MEDS("sword_swing_01.ogg")], impact: [MEDI("blunt_hit_01.ogg"), `${IMPACT}/impactWood_medium_001.ogg`] };
  }
  const heavy = has("heavy") && has("blade") || kind === "slashHeavy" || /greatsword|claymore|longsword|odachi|nodachi/.test(name);
  if (heavy) {
    return { swing: [MEDS("sword_heavy_swing_01.ogg")], impact: [MEDI("slash_flesh_01.ogg"), MEDI("blunt_hit_01.ogg")] };
  }
  if (el === "poison" || has("poison", "venom")) {
    return { swing: [MEDS("dagger_swing_01.ogg"), MEDS("sword_swing_01.ogg")], impact: [MEDI("stab_flesh_01.ogg")] };
  }
  if (/bow|crossbow/.test(name)) {
    return { swing: [`${MED}/bows/bow_release_01.ogg`], impact: [`${MED}/bows/arrow_hit_flesh_01.ogg`] };
  }
  if (/whip|flail|chain/.test(name)) {
    return { swing: [MEDS("sword_heavy_swing_01.ogg")], impact: [MEDI("slash_flesh_01.ogg")] };
  }
  // Default blade (swords/spears/pet weapons/etc.)
  return { swing: [MEDS("sword_swing_01.ogg")], impact: [MEDI("slash_flesh_01.ogg"), `${IMPACT}/impactGeneric_light_003.ogg`] };
}

export const BLOCK_SOUNDS: readonly string[] = [`${MED}/blocks/shield_block_metal_01.ogg`, `${MED}/blocks/shield_block_wood_01.ogg`];
export const CRIT_SOUNDS: readonly string[] = [`${MED}/clashes/sword_clash_01.ogg`, `${MED}/clashes/rapier_clash_01.ogg`];
export const CRIT_BELL_SOUNDS: readonly string[] = [0, 1, 2, 3, 4].map((i) => `${IMPACT}/impactBell_heavy_00${i}.ogg`);
export const CRIT_ANVIL_SOUND = `${MED}/forge/anvil_strike_01.ogg`;

export function playAttackSwing(ev: AttackEventLike): void {
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - lastBattleSwingAt < 85) return;
  lastBattleSwingAt = now;
  const { swing } = attackSoundsFor(ev);
  playSound(pick(swing), { volume: 0.16, throttleMs: 90, channel: "battle" });
}
export function playAttackImpact(ev: AttackEventLike): void {
  if (!ev || ev.miss) return;
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  const minGap = ev.crit ? 45 : 70;
  if (now - lastBattleImpactAt < minGap) return;
  lastBattleImpactAt = now;
  if (ev.blocked) { playSound(pick(BLOCK_SOUNDS), { volume: 0.28, throttleMs: 70, channel: "battle" }); return; }
  if (ev.crit) {
    // Clean two-layer crit (clash + soft bell) balanced below clipping threshold.
    playSound(pick(CRIT_SOUNDS), { volume: 0.36, rate: 0.94, throttleMs: 60, channel: "battle", priority: true });
    playSound(pick(CRIT_BELL_SOUNDS), { volume: 0.2, rate: 0.9, throttleMs: 90, channel: "battle" });
    return;
  }
  const { impact } = attackSoundsFor(ev);
  playSound(pick(impact), { volume: 0.25, throttleMs: 70, channel: "battle" });
}

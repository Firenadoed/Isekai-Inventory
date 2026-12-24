import { Fragment, Suspense, lazy, useRef, useState } from "react";
import WeaponIdle from "./components/WeaponIdle.tsx";
import type { CSSProperties, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, RefObject } from "react";
import type { ItemDef, PlacedItem, StashItem, ShopSlot, CombatantDef, WeaponStats, Recipe, CarriedItem, TradeOffer } from "./game/items.ts";
import type { Battle, BattleWeapon, AttackEvent, SideKey } from "./game/battle.ts";
import { PRESET_DECKS, loadDecks, saveDecks, recommendedDefIds, deckCost, fetchCommunityDecks, postCommunityDeck } from "./game/decks.ts";
import type { DeckSlot, CommunityDeck, PresetDeck } from "./game/decks.ts";

export interface HeldItem {
  uid?: any; defId: string; rot: number; sockets?: string[];
  carried?: CarriedItem[];
  source: "stash" | "backpack";
  from: { x: number; y: number; rot: number; sockets?: string[]; carried?: CarriedItem[] } | null;
}
export interface AvatarOpponent {
  asset?: string | null; name?: string; monogram?: string | null; pixelArt?: boolean;
  [key: string]: any;
}
import {
  COLS, ROWS, ITEM_DEFS, defById, dimsOf, cellsOf, canPlace, maskOf,
  isBagDef, placedBags, placedItems, bagCellsOf, itemsInsideBag, canPlaceBagWithCarried, rotateCarriedWithBag,
  shopOddsForRound, drawShopDefForRound, upgradeShopSlots, rollTradeOffer, tradeChanceForPlaced, RARITY_ORDER,
  weaponStats, placedWeapons, makeShop, makeMonster, randomShopDef, sellPriceOf, playerMaxHpForRound,
  goldForRound, rerollCostForCount, rerollShopSlots, shopHasRerollableSlot, carryReservedShop, priceForSlot, resolveBuyPrice, hasFirstBuyFree, shopEnteredEffects, RUN_MAX_HP, RUN_WIN_HEAL, runLossDamage,
  RECIPES, canMerge, applyRecipe, readyPlacedRecipes, recipePartnerStatus, selfUpgradeRecipeFor, startingBackpack, combatantFromPlaced, sanitizeLayout, starCellsOf, matchesAffects, isGemDef,
} from "./game/items.ts";
import { createBattle, tickBattle, TICK } from "./game/battle.ts";
import { playSfx, playAttackSwing, playAttackImpact, isSoundMuted, setSoundMuted, getSoundVolumes, setSoundVolumes, initMusic, playCountdownTick } from "./game/sounds.ts";
import type { SoundVolumes } from "./game/sounds.ts";
const SettingsPanel = lazy(() => import("./components/SettingsPanel.tsx").then((m) => ({ default: m.SettingsPanel })));
const CharacterSelectPanel = lazy(() => import("./components/CharacterSelectPanel.tsx").then((m) => ({ default: m.CharacterSelectPanel })));
import { CharSprite } from "./components/CharSprite.tsx";
import { CHARACTERS, characterById, loadSelectedCharacterId, saveSelectedCharacterId, enemyCharacterForName } from "./game/characters.ts";
import { travelMsForSpeed } from "./game/effects.ts";
import { useWindowPointerTracking } from "./lib/hooks/useWindowPointerTracking.ts";
import { useDialogFocus } from "./lib/hooks/useDialogFocus.ts";
import { useDocumentKeydown } from "./lib/hooks/useDocumentKeydown.ts";
import { useInterval } from "./lib/hooks/useInterval.ts";
import { useTimeout } from "./lib/hooks/useTimeout.ts";
import { useMusicBattleDuck } from "./lib/hooks/useMusicBattleDuck.ts";
import { BattleStatPlate } from "./components/BattleStatPlate.tsx";
import { BattleResultCard } from "./components/BattleResultCard.tsx";
import { RankEmblem } from "./components/RankEmblem.tsx";
import { rankForRating, rankProgressPct } from "./game/ranks.ts";
import { GameIcon } from "./components/GameIcons.tsx";
import { PrepBuildSummary } from "./components/PrepBuildSummary.tsx";
import { GuideModal } from "./components/GuideModal.tsx";
import AttackEffects from "./components/AttackEffects.tsx";
import { fetchRandomGhost, saveGhost, recordAdventureStageGhost, saveMatchResult, supabaseConfigured, ownerId } from "./game/ghosts.ts";
import { LiveMatchSession, generateRoomCode, normalizeRoomCode, isValidRoomCode, roundKind, seedForPvP, seedForMonsterBattle, monsterForLiveRound, PREP_SECONDS, SOLO_PREP_SECONDS, normalizePrepSeconds, RESULT_TIMEOUT_MS } from "./game/liveMatch.ts";
import { PrepTimeSelector } from "./components/PrepTimeSelector.tsx";
import type { MatchState } from "./game/liveMatch.ts";
import { LiveArenaSession, pairingsForRound, seedForArenaPvP, seedForArenaMonsterBattle, arenaStandings } from "./game/liveArena.ts";
import type { ArenaState } from "./game/liveArena.ts";
const LiveArenaPanel = lazy(() => import("./components/LiveArenaPanel.tsx").then((m) => ({ default: m.LiveArenaPanel })));
import { mulberry32 } from "./game/rng.ts";
import { useAuthSession } from "./lib/hooks/useAuthSession.ts";
import { fetchLeaderboard, recordArenaResult, recordLive1v1Result, signOut } from "./game/auth.ts";
import type { Profile } from "./game/auth.ts";
const AuthPanel = lazy(() => import("./components/AuthPanel.tsx").then((m) => ({ default: m.AuthPanel })));
const LeaderboardPanel = lazy(() => import("./components/LeaderboardPanel.tsx").then((m) => ({ default: m.LeaderboardPanel })));
import { createLiveTransport } from "./game/liveTransport.ts";
import type { LiveTransport } from "./game/liveTransport.ts";

// e.g. Golden Banana → "Food · Support · plus→weapon"; self-aura → "self→owner".
// Weapons emit no pattern in v1, so they show tags only.
const metaLine = (def: ItemDef): string => {
  const tags = (def.tags || []).map((t) => t[0].toUpperCase() + t.slice(1)).join(" · ");
  const pattern = (def.buff || def.passive) && def.star && (def.affects || []).length
    ? ` · ${def.star}→${(def.affects || []).join(",")}`
    : "";
  return tags + pattern;
};

// Item artwork: PNG when the def carries an `asset` path (every def now
// does; see public/assets/items/README-license.txt). The `icon` field is a
// 1-3 letter monogram label used only as a fallback if asset rendering
// fails; monogram text gets the .icon-mono badge styling (CSS).
const isMonogramText = (icon?: string | null): boolean => /^[A-Za-z]{1,3}$/.test(icon || "");
const isMonogramDef = (def?: ItemDef | null): boolean => !!def && isMonogramText(def.icon);
function ItemIcon({ def, className = "icon" }: { def: ItemDef; className?: string }) {
  if (def.asset) return <img src={def.asset} alt={def.name} loading="lazy" decoding="async" draggable={false} className="item-img" />;
  return <span className={className + (isMonogramDef(def) ? " icon-mono" : "")}>{def.icon}</span>;
}

// Enemy avatar: licence-verified PNG when the combatant carries an `asset`
// path, otherwise a plain-text monogram badge (no emoji fallback for
// enemies). See public/assets/enemies/README-license.txt.
// Only these side-view monster assets face right in their source art.
// Flip their battle fighter image toward the player; leave portraits and
// front-facing/already-left-facing enemies untouched.
const RIGHT_FACING_ENEMY_ART = /\/(?:beetle-crimson|cave-beetle|cave-snake|cave-spider|goblin-rogue|ogre-crimson|oni(?:-jade|-umber|-violet)?|orc-brute|serpent-(?:azure|lime|rose|venom)|skeleton-toxic|snake-toxic|wild-boar|wolf-(?:azure|crimson|ember|venom)|zombie)\.png$/;
function EnemyAvatar({ opponent, size = 96, facePlayer = false }: { opponent?: AvatarOpponent | null; size?: number; facePlayer?: boolean }) {
  if (opponent?.asset) {
    return <img src={opponent.asset} alt={opponent.name || "Enemy"} loading="lazy" decoding="async" draggable={false}
      className="object-contain drop-shadow-lg inline-block"
      style={{ width: size, height: size, ...(opponent.pixelArt ? { imageRendering: "pixelated" } : {}),
        ...(facePlayer && RIGHT_FACING_ENEMY_ART.test(opponent.asset) ? { transform: "scaleX(-1)" } : {}) }} />;
  }
  const mono = opponent?.monogram
    || (opponent?.name || "Enemy").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span aria-label={opponent?.name || "Enemy"} title={opponent?.name}
      className="inline-flex items-center justify-center rounded-full border-2 border-cream bg-panel-raised font-black text-cream drop-shadow-lg align-middle"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}>
      {mono}
    </span>
  );
}

// Clip a spanning masked-item sprite strictly to its occupied grid cells so it
// never bleeds over unoccupied corner boxes (or items sitting inside them).
function footprintMaskStyle(
  cells: Array<{ x: number; y: number }>,
  minX: number,
  minY: number,
  bw: number,
  bh: number,
): CSSProperties {
  const rects = cells
    .map((c) => `<rect x='${c.x - minX}' y='${c.y - minY}' width='1' height='1' rx='0.08' fill='white'/>`)
    .join("");
  const uri = `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${bw} ${bh}' preserveAspectRatio='none'>${rects}</svg>`,
  )}")`;
  return {
    WebkitMaskImage: uri,
    maskImage: uri,
    WebkitMaskSize: "100% 100%",
    maskSize: "100% 100%",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
  };
}

function MiniBackpack({
  placed,
  flashKey,
  activeKeys,
  weapons,
  battleOver = false,
  showLinks = false,
  style,
  onItemEnter,
  onItemMove,
  onItemLeave,
}: {
  placed: PlacedItem[];
  flashKey?: any;
  activeKeys?: Set<string>;
  weapons?: BattleWeapon[];
  battleOver?: boolean;
  showLinks?: boolean;
  style?: CSSProperties;
  onItemEnter?: (item: PlacedItem, def: ItemDef, ev: ReactMouseEvent) => void;
  onItemMove?: (ev: ReactMouseEvent) => void;
  onItemLeave?: () => void;
}) {
  const bags = placedBags(placed);
  const items = placedItems(placed);
  const bagCells = bagCellsOf(placed);
  const hasBags = bags.length > 0;
  const occupied = new Set(items.flatMap((p) => cellsOf(p).map((c) => c.x + "," + c.y)));
  const isItemActive = (uid: any): boolean =>
    (flashKey != null && String(uid) === String(flashKey)) || !!activeKeys?.has(String(uid));
  const activeCells = new Set(
    items.filter((p) => isItemActive(p.uid)).flatMap((p) => cellsOf(p).map((c) => c.x + "," + c.y)),
  );
  const weaponByKey = new Map<string, BattleWeapon>();
  if (weapons) {
    for (const w of weapons) weaponByKey.set(String(w.key), w);
  }
  const battleLinks: Array<{ key: string; x1: number; y1: number; x2: number; y2: number; color: string; active: boolean }> = [];
  const activeSupportUids = new Set<string>();
  if (showLinks) {
    const centerOf = (it: PlacedItem) => {
      const cs = cellsOf(it);
      const sx = cs.reduce((s, c) => s + c.x + 0.5, 0) / Math.max(1, cs.length);
      const sy = cs.reduce((s, c) => s + c.y + 0.5, 0) / Math.max(1, cs.length);
      return { x: (sx * 100) / COLS, y: (sy * 100) / ROWS };
    };
    const linkColorFor = (d: ItemDef): string => {
      if ((d.buff?.poison || 0) > 0 || (d.passive?.poison || 0) > 0 || d.tags?.includes("poison")) return "#C77DFF";
      if (d.tags?.includes("ice") || d.tags?.includes("mana") || (d.buff?.speed || 0) > 0 || (d.buff?.accuracy || 0) > 0 || (d.passive?.cold || 0) > 0) return "#4DE8D8";
      if ((d.passive?.block || 0) > 0 || d.tags?.includes("armor") || d.tags?.includes("shield")) return "#57B8FF";
      return "#FFC94D";
    };
    for (const src of items) {
      const srcDef = defById(src.defId);
      if (!srcDef.star || srcDef.star === "self" || !srcDef.affects?.length) continue;
      const starSet = new Set(starCellsOf(src).map((c) => c.x + "," + c.y));
      if (!starSet.size) continue;
      const sc = centerOf(src);
      const color = linkColorFor(srcDef);
      for (const dst of items) {
        if (String(dst.uid) === String(src.uid)) continue;
        const dstDef = defById(dst.defId);
        if (!matchesAffects(dstDef, srcDef.affects)) continue;
        if (!cellsOf(dst).some((c) => starSet.has(c.x + "," + c.y))) continue;
        const dc = centerOf(dst);
        const dstActive = !battleOver && isItemActive(dst.uid);
        const srcActive = !battleOver && isItemActive(src.uid);
        const active = dstActive || srcActive;
        if (dstActive) activeSupportUids.add(String(src.uid));
        battleLinks.push({ key: `${src.uid}->${dst.uid}`, x1: sc.x, y1: sc.y, x2: dc.x, y2: dc.y, color, active });
      }
    }
  }
  const tipHandlers = (item: PlacedItem, def: ItemDef) => (onItemEnter ? {
    onMouseEnter: (ev: ReactMouseEvent) => onItemEnter(item, def, ev),
    onMouseMove: onItemMove,
    onMouseLeave: onItemLeave,
  } : {});
  return (
    <div className={`bp-grid ${onItemEnter ? "" : "pointer-events-none"}`} style={{ ...style }}>
      {Array.from({ length: ROWS * COLS }, (_, i) => {
        const k = (i % COLS) + "," + Math.floor(i / COLS);
        const cls = "bp-cell"
          + (hasBags ? (bagCells.has(k) ? " unlocked" : " locked") : "")
          + (occupied.has(k) ? " occupied" : "")
          + (activeCells.has(k) ? " cell-active" : "");
        return <div key={i} className={cls} />;
      })}
      {bags.map((bag) => {
        const def = defById(bag.defId);
        const { w, h } = dimsOf(def, bag.rot);
        if (def.mask) {
          return (
            <Fragment key={bag.uid}>
              {cellsOf(bag).map((c, ci) => (
                <div key={bag.uid + ":" + ci} className={`placed-bag rarity-${def.rarity}`}
                  style={{ left: (c.x * 100) / COLS + "%", top: (c.y * 100) / ROWS + "%", width: (100 / COLS) + "%", height: (100 / ROWS) + "%", pointerEvents: "none" }} />
              ))}
            </Fragment>
          );
        }
        return (
          <div key={bag.uid} className={`placed-bag rarity-${def.rarity}`}
            style={{ left: (bag.x * 100) / COLS + "%", top: (bag.y * 100) / ROWS + "%", width: (w * 100) / COLS + "%", height: (h * 100) / ROWS + "%", pointerEvents: "none" }} />
        );
      })}
      {items.map((item) => {
        const def = defById(item.defId);
        const { w, h } = dimsOf(def, item.rot);
        const attacking = isItemActive(item.uid);
        const supporting = activeSupportUids.has(String(item.uid));
        const bw = weaponByKey.get(String(item.uid));
        const cdTotal = bw ? (bw.maxTimer || bw.cooldown || 1) : 0;
        const cdPct = bw && !battleOver && cdTotal > 0
          ? Math.max(0, Math.min(100, ((cdTotal - Math.max(0, bw.timer)) / cdTotal) * 100))
          : null;
        const cdBar = cdPct !== null ? (
          <div className="item-cd-track" aria-hidden="true">
            <div className={"item-cd-fill" + (cdPct >= 90 ? " ready" : "")} style={{ transform: `scaleX(${cdPct / 100})` }} />
          </div>
        ) : null;
        if (def.mask) {
          const cells = cellsOf(item);
          const minX = Math.min(...cells.map((c) => c.x)), maxX = Math.max(...cells.map((c) => c.x));
          const minY = Math.min(...cells.map((c) => c.y)), maxY = Math.max(...cells.map((c) => c.y));
          const bwSpan = maxX - minX + 1, bhSpan = maxY - minY + 1;
          return (
            <Fragment key={item.uid}>
              {cells.map((c, ci) => (
                <div key={item.uid + ":" + ci}
                  className={`placed-item rarity-${def.rarity} ${attacking ? "attacking" : ""} ${supporting ? "supporting-active" : ""}`}
                  style={{ left: (c.x * 100) / COLS + "%", top: (c.y * 100) / ROWS + "%", width: (100 / COLS) + "%", height: (100 / ROWS) + "%" }}
                  {...tipHandlers(item, def)} />
              ))}
              <div className={`placed-item-asset ${attacking ? "attacking" : ""} ${supporting ? "supporting-active" : ""}`}
                style={{ left: (minX * 100) / COLS + "%", top: (minY * 100) / ROWS + "%", width: (bwSpan * 100) / COLS + "%", height: (bhSpan * 100) / ROWS + "%", ...footprintMaskStyle(cells, minX, minY, bwSpan, bhSpan) }}>
                <ItemIcon def={def} />
                {(item.sockets || []).length > 0 && (
                  <span className="socket-dots">{(item.sockets || []).map((g: string, gi: number) => <span key={gi}>{defById(g)?.icon}</span>)}</span>
                )}
                {cdBar}
              </div>
            </Fragment>
          );
        }
        return (
          <div key={item.uid}
            className={`placed-item rarity-${def.rarity} ${attacking ? "attacking" : ""} ${supporting ? "supporting-active" : ""}`}
            style={{ left: (item.x * 100) / COLS + "%", top: (item.y * 100) / ROWS + "%", width: (w * 100) / COLS + "%", height: (h * 100) / ROWS + "%" }}
            {...tipHandlers(item, def)}>
            <ItemIcon def={def} />
            {!attacking && !supporting && <WeaponIdle id={def.id} x={item.x} y={item.y} />}
            {(item.sockets || []).length > 0 && (
              <span className="socket-dots">{(item.sockets || []).map((g: string, gi: number) => <span key={gi}>{defById(g)?.icon}</span>)}</span>
            )}
            {cdBar}
          </div>
        );
      })}
      {battleLinks.length > 0 && (
        <svg className="battle-links-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {battleLinks.map((ln) => (
            <g key={ln.key} className={ln.active ? "battle-link battle-link-active" : "battle-link"} style={{ color: ln.color }}>
              <line x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2} stroke="currentColor" vectorEffect="non-scaling-stroke" />
              <circle cx={ln.x1} cy={ln.y1} r={ln.active ? 1.8 : 1.15} fill="currentColor" />
              <circle cx={ln.x2} cy={ln.y2} r={ln.active ? 2.1 : 1.35} fill="currentColor" />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

const DEATH_PARTICLES = [
  { x: -58, y: -42, c: "#4DE8D8", s: 9, d: 0 },
  { x: -34, y: -68, c: "#FF7EB6", s: 8, d: 30 },
  { x: 10, y: -74, c: "#FFC94D", s: 10, d: 15 },
  { x: 48, y: -56, c: "#9B6BFF", s: 8, d: 45 },
  { x: 66, y: -14, c: "#FFF1CF", s: 7, d: 25 },
  { x: 54, y: 34, c: "#4DE8D8", s: 9, d: 55 },
  { x: 12, y: 52, c: "#FF7EB6", s: 8, d: 35 },
  { x: -38, y: 44, c: "#FFC94D", s: 9, d: 20 },
  { x: -64, y: 8, c: "#9B6BFF", s: 7, d: 50 },
  { x: 0, y: -32, c: "#FFF1CF", s: 11, d: 10 },
];
// Weapon stat line from a def (shop/stash) or a weaponStats() result.
const weaponStatLine = (s: ItemDef | WeaponStats | { damage?: number; damageMin?: number; damageMax?: number; accuracy?: number; staminaCost?: number; sockets?: number }): string =>
  `${s.damageMin ?? s.damage}–${s.damageMax ?? s.damage} · ${s.accuracy ?? 100}% · ⚡${s.staminaCost ?? 0} · ${s.sockets ?? 0}`;

const MENU_FIREFLIES = [
  { x: 6, y: 62, s: 5, c: "#4DE8D8", d: -1, t: 9 }, { x: 14, y: 38, s: 4, c: "#FFC94D", d: -4, t: 11 },
  { x: 22, y: 70, s: 3, c: "#FF7EB6", d: -7, t: 8 }, { x: 30, y: 30, s: 4, c: "#FFF1CF", d: -2, t: 12 },
  { x: 38, y: 78, s: 5, c: "#4DE8D8", d: -5, t: 10 }, { x: 47, y: 22, s: 3, c: "#FFC94D", d: -8, t: 9 },
  { x: 55, y: 66, s: 4, c: "#FF7EB6", d: -3, t: 13 }, { x: 63, y: 42, s: 3, c: "#4DE8D8", d: -6, t: 8 },
  { x: 71, y: 74, s: 5, c: "#FFF1CF", d: -9, t: 11 }, { x: 79, y: 28, s: 4, c: "#FFC94D", d: -2.5, t: 10 },
  { x: 86, y: 58, s: 3, c: "#4DE8D8", d: -5.5, t: 9 }, { x: 92, y: 36, s: 5, c: "#FF7EB6", d: -7.5, t: 12 },
  { x: 10, y: 84, s: 4, c: "#FFF1CF", d: -4.5, t: 10 }, { x: 44, y: 52, s: 3, c: "#FFC94D", d: -1.5, t: 8 },
  { x: 67, y: 14, s: 3, c: "#4DE8D8", d: -6.5, t: 11 }, { x: 88, y: 82, s: 4, c: "#FFF1CF", d: -3.5, t: 9 },
  { x: 26, y: 88, s: 3, c: "#4DE8D8", d: -8.5, t: 12 }, { x: 58, y: 86, s: 4, c: "#FF7EB6", d: -5, t: 10 },
];

// Main-menu backdrop: hand-drawn SVG redraw of the user's reference images
// (thatched hut, dirt path, big sky) graded to Portal Twilight — indigo sky,
// cyan portal moon, purple clouds, sakura tree, warm golden thatch lit
// against the dusk. Original vector art, no external/stock imagery.
// Composition: hut right, path centre-foreground, open sky left for title.
function MenuHutBackground() {
  return (
    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 675" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="menuSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#12082E" /><stop offset="38%" stopColor="#2A1454" /><stop offset="72%" stopColor="#146B73" /><stop offset="100%" stopColor="#57C9B8" />
        </linearGradient>
        <linearGradient id="menuGrass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2E7D6B" /><stop offset="100%" stopColor="#1D4A44" />
        </linearGradient>
        <radialGradient id="menuMoon" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8FF5FF" /><stop offset="55%" stopColor="#2ED9C9" /><stop offset="82%" stopColor="#7A4FD0" /><stop offset="100%" stopColor="#FF7EB6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="675" fill="url(#menuSky)" />
      {/* stars + glowing portal moon, top-right (reference composition) */}
      <g fill="#FFF1CF"><circle cx="90" cy="70" r="2.2" /><circle cx="300" cy="45" r="1.8" /><circle cx="520" cy="85" r="2.2" /><circle cx="700" cy="55" r="1.8" /><circle cx="160" cy="170" r="1.6" /><circle cx="620" cy="150" r="1.6" /><circle cx="420" cy="120" r="1.5" /></g>
      <circle cx="1022" cy="108" r="108" fill="url(#menuMoon)" opacity=".95" />
      <circle cx="1022" cy="108" r="58" fill="#2ED9C9" opacity=".85" />
      <circle cx="1002" cy="92" r="10" fill="#8FF5FF" opacity=".8" /><circle cx="1042" cy="122" r="7" fill="#8FF5FF" opacity=".7" />
      {/* clouds: big top-left cluster trailing down-left, like the reference */}
      <g fill="#B57EDC">
        <ellipse cx="150" cy="92" rx="175" ry="58" /><ellipse cx="95" cy="70" rx="95" ry="52" /><ellipse cx="235" cy="66" rx="85" ry="44" />
        <ellipse cx="310" cy="168" rx="92" ry="42" /><ellipse cx="352" cy="142" rx="58" ry="34" />
        <ellipse cx="405" cy="248" rx="76" ry="36" /><ellipse cx="440" cy="226" rx="44" ry="26" />
        <ellipse cx="452" cy="312" rx="58" ry="28" />
      </g>
      <g fill="#FF9EC4" opacity=".8"><ellipse cx="150" cy="118" rx="150" ry="34" /><ellipse cx="405" cy="268" rx="62" ry="22" /></g>
      {/* distant mountains + treeline */}
      <path d="M240,372 L430,292 L560,344 L705,300 L900,352 L1200,330 L1200,440 L240,440 Z" fill="#4A3A7A" opacity=".85" />
      <g fill="#2A1E4E">
        <circle cx="300" cy="408" r="34" /><circle cx="350" cy="396" r="28" /><circle cx="520" cy="402" r="30" /><circle cx="565" cy="392" r="24" /><circle cx="650" cy="404" r="28" />
      </g>
      {/* tiny distant hut, centre-left like the reference */}
      <g>
        <polygon points="438,392 472,366 506,392" fill="#C9A44E" stroke="#8A6D2F" strokeWidth="3" strokeLinejoin="round" />
        <rect x="450" y="392" width="44" height="30" fill="#77563C" stroke="#4E3524" strokeWidth="3" />
      </g>
      {/* ground */}
      <path d="M0,448 Q400,412 760,446 T1200,458 L1200,675 L0,675 Z" fill="url(#menuGrass)" />
      <ellipse cx="300" cy="520" rx="220" ry="34" fill="#3FA88F" opacity=".5" />
      <ellipse cx="1020" cy="560" rx="200" ry="30" fill="#3FA88F" opacity=".4" />
      {/* big tree cropping in from the left edge */}
      <g>
        <path d="M52,470 C58,400 70,340 96,292 L126,306 C104,356 96,410 96,470 Z" fill="#6B4632" />
        <path d="M96,330 C60,300 30,286 -10,282 M100,300 C140,270 175,256 210,252" stroke="#6B4632" strokeWidth="13" fill="none" strokeLinecap="round" />
        <g fill="#4A2A6B"><circle cx="40" cy="210" r="86" /><circle cx="150" cy="140" r="94" /><circle cx="235" cy="205" r="70" /></g>
        <g fill="#7A4FA3"><circle cx="110" cy="250" r="76" /><circle cx="205" cy="155" r="62" /><circle cx="25" cy="320" r="64" /></g>
        <g fill="#FF9EC4" opacity=".95"><circle cx="150" cy="205" r="44" /><circle cx="70" cy="280" r="38" /><circle cx="215" cy="125" r="34" /></g>
      </g>
      {/* tree top-right behind the roof */}
      <g fill="#4A2A6B"><circle cx="1120" cy="70" r="78" /><circle cx="1195" cy="130" r="66" /></g>
      <g fill="#FF9EC4" opacity=".9"><circle cx="1095" cy="105" r="42" /><circle cx="1175" cy="60" r="36" /></g>
      {/* hut shadow */}
      <ellipse cx="945" cy="548" rx="275" ry="24" fill="#12082E" opacity=".45" />
      {/* hut walls */}
      <g strokeLinejoin="round">
        <polygon points="705,352 955,338 955,522 705,528" fill="#4B3444" stroke="#241B35" strokeWidth="4" />
        <polygon points="955,338 1178,368 1178,522 955,522" fill="#37283F" stroke="#241B35" strokeWidth="4" />
        <path d="M760,348 V524 M820,344 V524 M880,342 V523 M1015,356 V520 M1075,362 V520 M1128,368 V520" stroke="#4E3524" strokeWidth="3" opacity=".45" />
        {/* door + side window */}
        <rect x="800" y="406" width="80" height="120" fill="#8A6544" stroke="#4E3524" strokeWidth="4" />
        <path d="M840,408 V524" stroke="#4E3524" strokeWidth="3" opacity=".6" />
        <circle cx="864" cy="470" r="5" fill="#2E1F45" />
        <rect x="1096" y="396" width="46" height="58" fill="#2E3B47" stroke="#3B2A1D" strokeWidth="4" />
        <path d="M1119,396 V454 M1096,425 H1142" stroke="#3B2A1D" strokeWidth="3" />
        {/* stone foundation */}
        <rect x="700" y="502" width="478" height="34" fill="#6B5B8A" opacity=".9" />
        <g fill="#9A8FB5" stroke="#5B4B8A" strokeWidth="3">
          <circle cx="722" cy="522" r="19" /><circle cx="762" cy="528" r="21" /><circle cx="806" cy="522" r="18" /><circle cx="848" cy="528" r="20" />
          <circle cx="892" cy="522" r="18" /><circle cx="932" cy="528" r="20" /><circle cx="982" cy="524" r="19" /><circle cx="1026" cy="528" r="21" />
          <circle cx="1070" cy="522" r="18" /><circle cx="1112" cy="528" r="20" /><circle cx="1154" cy="524" r="18" />
        </g>
        {/* thatched roof */}
        <polygon points="625,362 835,185 1075,205 1200,300 1188,368 1020,388 762,392" fill="#DCBB67" stroke="#8A6D2F" strokeWidth="5" />
        <polygon points="625,362 835,185 982,206 958,388 762,392" fill="#E8CB7A" stroke="#8A6D2F" strokeWidth="4" strokeLinejoin="round" />
        <path d="M640,352 Q760,378 960,380 M960,380 Q1080,376 1178,358" stroke="#A67F35" strokeWidth="5" fill="none" />
        <g stroke="#B78F3E" strokeWidth="3" opacity=".55" strokeLinecap="round">
          <path d="M700,320 L730,352 M760,285 L795,340 M830,250 L860,320 M900,240 L925,315 M970,250 L985,320" />
          <path d="M1010,300 L1035,345 M1080,310 L1100,350 M1140,325 L1152,355 M690,350 L715,375 M810,330 L835,365" />
        </g>
        <g stroke="#8A6D2F" strokeWidth="4" strokeLinecap="round">
          <path d="M700,282 l-10,-22 M760,248 l-8,-22 M825,214 l-6,-22 M890,205 l-2,-22 M955,210 l4,-20 M1020,222 l8,-18 M1085,242 l10,-16" />
        </g>
      </g>
      {/* dirt path from the door to the foreground */}
      <g>
        <polygon points="822,528 892,528 985,675 425,675" fill="#DBBE8F" />
        <ellipse cx="770" cy="600" rx="105" ry="20" fill="#C8A875" opacity=".7" />
        <ellipse cx="660" cy="648" rx="80" ry="16" fill="#C8A875" opacity=".6" />
        <ellipse cx="850" cy="640" rx="60" ry="14" fill="#C8A875" opacity=".6" />
        <g fill="#9A8FB5" stroke="#5B4B8A" strokeWidth="2">
          <ellipse cx="720" cy="585" rx="17" ry="10" /><ellipse cx="905" cy="610" rx="20" ry="12" /><ellipse cx="800" cy="655" rx="24" ry="13" /><ellipse cx="620" cy="630" rx="15" ry="9" />
        </g>
      </g>
      {/* foreground rocks */}
      <g fill="#8B7BB8" stroke="#5B4B8A" strokeWidth="4">
        <polygon points="0,675 0,618 52,600 118,622 128,675" />
        <polygon points="108,675 128,632 178,620 196,675" />
        <polygon points="1035,675 1062,618 1128,606 1200,636 1200,675" />
        <polygon points="968,675 992,642 1032,640 1046,675" />
      </g>
      <g stroke="#2FA88F" strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M210,560 l-6,-34 M222,562 l4,-30 M198,562 l-14,-24 M1080,575 l-6,-32 M1092,577 l4,-28 M1068,577 l-14,-22" />
        <path d="M330,615 l-5,-28 M342,617 l3,-24 M980,615 l-5,-26 M992,617 l3,-22" />
      </g>
      <g fill="#FFFFFF"><circle cx="250" cy="585" r="4" /><circle cx="1020" cy="555" r="4" /><circle cx="150" cy="640" r="4" /></g>
      <g fill="#FFC94D"><circle cx="275" cy="600" r="4" /><circle cx="1000" cy="580" r="4" /></g>
    </svg>
  );
}

function HeartIcon({ filled = true, className = "w-5 h-5" }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 21s-7.5-4.9-10-9.3C.4 8 2.4 4.5 6 4.5c2 0 3.4 1.1 4.2 2.3h3.6C14.6 5.6 16 4.5 18 4.5c3.6 0 5.6 3.5 4 7.2C19.5 16.1 12 21 12 21z"
        fill={filled ? "#FF5277" : "none"} stroke="#241B35" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

/* tooltip-clamp:start */
/* Pure tooltip placement: anchor next to the cursor, flip to stay inside the
   viewport (8px margins), and shift left of / above the battle button rect
   (avoidRect) until there is no overlap. Sizes are estimates (320x190). */
export interface TooltipOpts { w?: number; h?: number; vw?: number; vh?: number; margin?: number; gap?: number; avoidRect?: { left: number; top: number; right: number; bottom: number } | null }
export function clampTooltipPos(cx: number, cy: number, opts: TooltipOpts = {}): { left: number; top: number } {
  const vw = opts.vw ?? (typeof window !== "undefined" ? window.innerWidth : 1366);
  const vh = opts.vh ?? (typeof window !== "undefined" ? window.innerHeight : 768);
  const m = opts.margin ?? 8;
  const w = Math.min(opts.w ?? 320, Math.max(160, vw - 2 * m));
  const h = opts.h ?? 190;
  const gap = opts.gap ?? 14;
  const clampX = (v: number): number => Math.min(Math.max(v, m), Math.max(m, vw - m - w));
  const clampY = (v: number): number => Math.min(Math.max(v, m), Math.max(m, vh - m - h));
  let left = cx + gap;
  let top = cy + gap;
  if (left + w > vw - m) left = cx - w - gap;
  if (top + h > vh - m) top = cy - h - gap;
  left = clampX(left);
  top = clampY(top);
  const avoid = opts.avoidRect;
  if (avoid) {
    const overlaps = (l: number, t: number): boolean => l < avoid.right && l + w > avoid.left && t < avoid.bottom && t + h > avoid.top;
    if (overlaps(left, top)) {
      const candidates = [
        [clampX(avoid.left - gap - w), top],
        [left, clampY(avoid.top - gap - h)],
        [clampX(avoid.left - gap - w), clampY(avoid.top - gap - h)],
        [clampX(avoid.right + gap), top],
        [left, clampY(avoid.bottom + gap)],
      ];
      for (const [cl, ct] of candidates) {
        if (!overlaps(cl, ct)) { left = cl; top = ct; break; }
      }
    }
  }
  return { left, top };
}
/* tooltip-clamp:end */

type PaletteCategoryId = "all" | "weapons" | "combined" | "healing" | "modifiers" | "gems" | "food" | "defense";
const isHealingDef = (d: ItemDef): boolean =>
  d.passive?.heal != null || d.passive?.regen != null || !!d.triggers?.some((t) => t.heal != null || t.regen != null) || !!d.tags?.includes("healing");
const PALETTE_CATEGORIES: Array<{ id: PaletteCategoryId; label: string; test: (d: ItemDef) => boolean }> = [
  { id: "all", label: "All", test: () => true },
  { id: "weapons", label: "Weapons", test: (d) => d.type === "weapon" },
  { id: "combined", label: "Combined", test: (d) => !!d.recipeOnly },
  { id: "healing", label: "Healing", test: isHealingDef },
  { id: "modifiers", label: "Modifiers", test: (d) => (d.buff != null || d.passive != null) && !isHealingDef(d) },
  { id: "gems", label: "Gems", test: (d) => !!d.gem },
  { id: "food", label: "Food", test: (d) => !!d.tags?.includes("food") },
  { id: "defense", label: "Defense", test: (d) => !!d.tags?.includes("defence") },
];

interface LiveRoomPanelProps {
  matchUi: MatchState | null;
  transportKind: string;
  prepSeconds: number;
  onPrepSecondsChange: (seconds: number) => void;
  onCreate: (code: string) => void;
  onJoin: (code: string) => void;
  onLeave: () => void;
  onClose: () => void;
}

function LiveRoomPanel({ matchUi, transportKind, prepSeconds, onPrepSecondsChange, onCreate, onJoin, onLeave, onClose }: LiveRoomPanelProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  const [joinCode, setJoinCode] = useState("");
  const [err, setErr] = useState("");
  const tryJoin = (): void => {
    const code = normalizeRoomCode(joinCode);
    if (!isValidRoomCode(code)) { setErr("Enter a valid 4-6 character room code (letters A-Z and digits, no 0/O/1/I/L)."); return; }
    setErr("");
    onJoin(code);
  };
  return (
    <>
      <div className="fixed inset-0 bg-black/60 z-[85]" onClick={onClose} aria-hidden="true" />
      <div className="fixed inset-0 z-[86] flex items-center justify-center pointer-events-none px-3 py-6">
        <div ref={dialogRef} tabIndex={-1} className="panel pointer-events-auto w-full max-w-md p-4" role="dialog" aria-modal="true" aria-label="Live 1v1 room">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="font-black text-xl text-cream">Live 1v1 Rooms</h3>
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg bg-panel-raised border border-plum hover:bg-aurora font-bold text-sm">Close</button>
          </div>
          <p className="text-sm text-lavender mb-3">15 synchronized rounds: monster rounds 1–3, 5–7, 9–11, 13–14 · PvP vs each other's locked builds on rounds 4, 8, 12 · Demon Lord boss race on round 15. Both players build simultaneously, then <b>Lock Build</b>.</p>
          {matchUi ? (
            <div className="space-y-2">
              <p className="text-center">Room code<br /><span className="font-black text-3xl tracking-[0.3em] text-gold">{matchUi.code}</span></p>
              <p className="text-sm text-center text-lavender">
                {matchUi.peerId ? `Connected with ${matchUi.peerName || "your opponent"} — ${transportKind === "supabase" ? "online (Supabase)" : "local tabs"}.` : "Waiting for opponent… share this code with them."}
              </p>
              {matchUi.role === "host" && matchUi.phase === "lobby" && (
                <PrepTimeSelector value={prepSeconds} onChange={onPrepSecondsChange} />
              )}
              {matchUi.role !== "host" && (
                <p className="text-xs text-center text-lavender">Prep time is set by the host ({prepSeconds >= 60 ? "1m" : `${prepSeconds}s`} per round).</p>
              )}
              <div className="flex gap-2 justify-center pt-1">
                <button type="button" onClick={onLeave} className="px-4 py-2 rounded-lg bg-panel-raised border border-plum hover:bg-aurora font-bold text-sm text-cream">Leave room</button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <PrepTimeSelector value={prepSeconds} onChange={onPrepSecondsChange} />
              <button type="button" onClick={() => onCreate(generateRoomCode())} className="w-full px-4 py-2.5 rounded-xl btn-primary font-black">Create room</button>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); tryJoin(); }}>
                <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="Room code" aria-label="Room code" aria-invalid={Boolean(err)}
                  className="flex-1 bg-black/40 border border-plum rounded-lg px-3 py-2 font-black tracking-widest text-center uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD97D]" maxLength={6} />
                <button type="submit" className="px-4 py-2 rounded-lg bg-panel-raised border border-plum hover:bg-aurora font-bold text-sm text-cream">Join</button>
              </form>
              {err && <p role="alert" className="text-sm text-danger-soft">{err}</p>}
              <p className="text-xs text-lavender">
                {supabaseConfigured
                  ? "Online: rooms sync in real time via Supabase Realtime — share the code anywhere."
                  : "Local transport: open the game in a second tab or window and join there — rooms sync between tabs of this browser. Configure VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (see .env.example) for online play across devices."}
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

interface BuildBuilderProps {
  slots: Array<DeckSlot | null>;
  equipped: number;
  isSignedIn?: boolean;
  authorName?: string;
  communityDecks?: CommunityDeck[];
  communityLoading?: boolean;
  onRefreshCommunity?: () => void;
  onPostBuild?: (name: string, desc: string, items: DeckSlot["items"]) => Promise<{ ok: boolean; error?: string; source: "supabase" | "local" }>;
  onRequestLogin?: () => void;
  onSlotChange: (i: number, slot: DeckSlot | null) => void;
  onEquip: (i: number) => void;
  onClose: () => void;
}

const RARITY_BORDER_HEX: Record<string, string> = {
  common: "#D9D2C3",
  rare: "#57B8FF",
  epic: "#A06BFF",
  legendary: "#FFC94D",
  godly: "#FF7EB6",
};

function BuildBuilder({
  slots,
  equipped,
  isSignedIn,
  authorName = "Wanderer",
  communityDecks = [],
  communityLoading = false,
  onRefreshCommunity,
  onPostBuild,
  onRequestLogin,
  onSlotChange,
  onEquip,
  onClose,
}: BuildBuilderProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  const [active, setActive] = useState(equipped);
  const [paletteDef, setPaletteDef] = useState<string | null>(null);
  const [rotSteps, setRotSteps] = useState(0);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<PaletteCategoryId>("all");
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [browseTab, setBrowseTab] = useState<"official" | "community">("official");
  const [confirmDeck, setConfirmDeck] = useState<PresetDeck | null>(null);
  const [postOpen, setPostOpen] = useState(false);
  const [postDesc, setPostDesc] = useState("");
  const [postBusy, setPostBusy] = useState(false);
  const [postMsg, setPostMsg] = useState<{ text: string; isError?: boolean } | null>(null);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [dragGhost, setDragGhost] = useState<{ defId: string; rot: number; fromIdx: number; x: number; y: number; cell: { x: number; y: number } | null } | null>(null);
  const [tipDef, setTipDef] = useState<ItemDef | null>(null);
  const [tipXY, setTipXY] = useState({ x: 16, y: 16 });
  const gridRef = useRef<HTMLDivElement>(null);
  const dragSessionRef = useRef<{ kind: "palette" | "move"; defId: string; fromIdx: number; rot: number; pointerId: number; startX: number; startY: number; moved: boolean } | null>(null);
  const justDraggedRef = useRef(false);
  const slot = slots[active];
  const items = slot?.items ?? [];
  const placedView: PlacedItem[] = items.map((it, i) => ({ uid: i, ...it }));

  useDocumentKeydown(true, (ev: KeyboardEvent): void => {
    if (ev.key === "Escape") {
      if (postOpen) { setPostOpen(false); return; }
      if (confirmDeck) { setConfirmDeck(null); return; }
      onClose();
      return;
    }
    const tag = (ev.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (ev.key === "r" || ev.key === "R") {
      const step = ev.shiftKey ? 3 : 1;
      setRotSteps((r) => (r + step) % 4);
      if (dragSessionRef.current) {
        dragSessionRef.current.rot = (dragSessionRef.current.rot + step) % 4;
        setDragGhost((g) => (g ? { ...g, rot: dragSessionRef.current!.rot } : null));
      }
    } else if (ev.key === "q" || ev.key === "Q") {
      setRotSteps((r) => (r + 3) % 4);
      if (dragSessionRef.current) {
        dragSessionRef.current.rot = (dragSessionRef.current.rot + 3) % 4;
        setDragGhost((g) => (g ? { ...g, rot: dragSessionRef.current!.rot } : null));
      }
    }
  });

  const commit = (nextItems: typeof items): void => {
    onSlotChange(active, { name: slot?.name ?? `Deck ${active + 1}`, items: nextItems });
  };
  const placeAt = (x: number, y: number): void => {
    if (!paletteDef) return;
    if (!canPlace(placedView, paletteDef, rotSteps, x, y, null, { ignoreBags: true })) { playSfx("denied", { volume: 0.3 }); return; }
    commit([...items, { defId: paletteDef, x, y, rot: rotSteps }]);
    playSfx("place", { volume: 0.35 });
  };
  const removeAt = (idx: number): void => {
    commit(items.filter((_, i) => i !== idx));
    playSfx("back", { volume: 0.3 });
  };
  const rotateItemAt = (idx: number): void => {
    const it = items[idx];
    const nextRot = (((it.rot + 1) % 4) + 4) % 4;
    const others = placedView.filter((_, i) => i !== idx);
    if (!canPlace(others, it.defId, nextRot, it.x, it.y, null, { ignoreBags: true })) { playSfx("denied", { volume: 0.3 }); return; }
    commit(items.map((x, i) => (i === idx ? { ...x, rot: nextRot } : x)));
    playSfx("place", { volume: 0.3 });
  };
  const loadDeckImmediate = (deck: PresetDeck): void => {
    onSlotChange(active, { name: deck.name, items: deck.items.map((it) => ({ ...it })) });
    setConfirmDeck(null);
    setPaletteDef(null);
    playSfx("confirm", { volume: 0.4 });
  };
  const requestLoadDeck = (deck: PresetDeck): void => {
    if (items.length > 0) {
      setConfirmDeck(deck);
    } else {
      loadDeckImmediate(deck);
    }
  };
  const submitPostBuild = async (): Promise<void> => {
    if (!onPostBuild || !items.length || postBusy) return;
    const deckName = (slot?.name ?? "").trim() || `Deck ${active + 1}`;
    setPostBusy(true);
    setPostMsg(null);
    try {
      const res = await onPostBuild(deckName, postDesc, items);
      if (res.ok) {
        setPostOpen(false);
        setPostDesc("");
        setBrowseTab("community");
        setPostMsg({
          text: res.source === "supabase"
            ? `Published "${deckName}" — Made by: ${authorName}!`
            : `Saved "${deckName}" locally (Made by: ${authorName}).`,
        });
        playSfx("confirm", { volume: 0.45 });
      } else {
        setPostMsg({ text: res.error || "Could not publish build.", isError: true });
        playSfx("denied", { volume: 0.35 });
      }
    } finally {
      setPostBusy(false);
    }
  };

  const cellFromClient = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const el = gridRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const x = Math.floor(((clientX - r.left) / r.width) * COLS);
    const y = Math.floor(((clientY - r.top) / r.height) * ROWS);
    return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
  };
  const beginBuilderDrag = (session: { kind: "palette" | "move"; defId: string; fromIdx: number; rot: number }, ev: ReactPointerEvent): void => {
    if (ev.button !== 0 || dragSessionRef.current) return;
    // On touch inside the scrollable palette, let native vertical scroll work; users tap-to-select + tap-to-place.
    if (session.kind === "palette" && ev.pointerType === "touch") return;
    const isTouch = ev.pointerType === "touch";
    dragSessionRef.current = { ...session, pointerId: ev.pointerId, startX: ev.clientX, startY: ev.clientY, moved: false };
    const cleanup = (): void => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onCancel);
    };
    const onMove = (e: PointerEvent): void => {
      const s = dragSessionRef.current;
      if (!s || e.pointerId !== s.pointerId) return;
      if (!s.moved && Math.hypot(e.clientX - s.startX, e.clientY - s.startY) > (isTouch ? 10 : 6)) {
        s.moved = true;
        setTipDef(null);
      }
      if (s.moved) {
        const targetY = isTouch ? e.clientY - 44 : e.clientY;
        const cell = cellFromClient(e.clientX, targetY);
        setDragGhost({ defId: s.defId, rot: s.rot, fromIdx: s.fromIdx, x: e.clientX, y: targetY, cell });
      }
    };
    const onCancel = (e?: Event): void => {
      const s = dragSessionRef.current;
      if (e instanceof PointerEvent && s && e.pointerId !== s.pointerId) return;
      cleanup();
      dragSessionRef.current = null;
      setDragGhost(null);
    };
    const onUp = (e: PointerEvent): void => {
      const s = dragSessionRef.current;
      if (!s || e.pointerId !== s.pointerId) return;
      cleanup();
      dragSessionRef.current = null;
      setDragGhost(null);
      if (!s.moved) return;
      justDraggedRef.current = true;
      setTimeout(() => { justDraggedRef.current = false; }, 80);
      const targetY = isTouch ? e.clientY - 44 : e.clientY;
      const cell = cellFromClient(e.clientX, targetY);
      if (!cell) return;
      if (s.kind === "palette") {
        if (!canPlace(placedView, s.defId, s.rot, cell.x, cell.y, null, { ignoreBags: true })) { playSfx("denied", { volume: 0.3 }); return; }
        commit([...items, { defId: s.defId, x: cell.x, y: cell.y, rot: s.rot }]);
      } else {
        const others = placedView.filter((_, i) => i !== s.fromIdx);
        if (!canPlace(others, s.defId, s.rot, cell.x, cell.y, null, { ignoreBags: true })) { playSfx("denied", { volume: 0.3 }); return; }
        commit(items.map((it, i) => (i === s.fromIdx ? { ...it, x: cell.x, y: cell.y, rot: s.rot } : it)));
      }
      playSfx("place", { volume: 0.35 });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onCancel);
  };

  // Grid-snapped placement preview (works both while dragging and while placing a selected item).
  const activePreview = dragGhost?.cell
    ? { defId: dragGhost.defId, rot: dragGhost.rot, cell: dragGhost.cell, ignoreIdx: dragGhost.fromIdx }
    : paletteDef && hoverCell
      ? { defId: paletteDef, rot: rotSteps, cell: hoverCell, ignoreIdx: -1 }
      : null;
  const previewCells = new Map<string, boolean>();
  let previewValid = false;
  if (activePreview) {
    const pdef = defById(activePreview.defId);
    const baseBoard = activePreview.ignoreIdx >= 0
      ? placedView.filter((_, i) => i !== activePreview.ignoreIdx)
      : placedView;
    previewValid = canPlace(baseBoard, activePreview.defId, activePreview.rot, activePreview.cell.x, activePreview.cell.y, null, { ignoreBags: true });
    for (const [dx, dy] of maskOf(pdef, activePreview.rot)) {
      const cx = activePreview.cell.x + dx;
      const cy = activePreview.cell.y + dy;
      if (cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS) previewCells.set(`${cx},${cy}`, previewValid);
    }
  }

  const categoryTest = PALETTE_CATEGORIES.find((c) => c.id === category)?.test ?? ((): boolean => true);
  const palette = ITEM_DEFS
    .filter((d) => categoryTest(d) && (d.name.toLowerCase().includes(search.toLowerCase()) || d.id.includes(search.toLowerCase())))
    .sort((a, b) => ((a.type === "weapon" ? 0 : 1) - (b.type === "weapon" ? 0 : 1)) || a.name.localeCompare(b.name));
  const totalGold = deckCost(items);
  const shownDecks: PresetDeck[] = browseTab === "official" ? PRESET_DECKS : communityDecks;

  return (
    <>
      <div className="arena-modal-backdrop fixed inset-0 bg-[#0B071A]/82 backdrop-blur-sm z-[94]" onClick={onClose} aria-hidden="true" />
      <div className="fixed inset-0 z-[95] flex items-center justify-center pointer-events-none p-3 sm:p-4">
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="deck-builder-title"
          className="arena-modal-panel pointer-events-auto w-full max-w-[1080px] h-[min(860px,93dvh)] flex flex-col overflow-hidden rounded-2xl bg-[#1B1338]/96 backdrop-blur-md border-2 border-gold/65 shadow-[0_24px_64px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,241,207,0.12)] text-cream focus:outline-none"
        >
          {/* FIXED HEADER */}
          <header className="shrink-0 px-5 pt-4 pb-3 border-b border-plum/35 bg-[#150E2E]/85">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-panel border border-gold/55 text-gold shrink-0" aria-hidden="true">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="7" width="18" height="13" rx="1.5" />
                    <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18M12 13v4" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <h3 id="deck-builder-title" className="font-black text-lg sm:text-xl leading-tight text-cream truncate">
                    Deck Builder
                  </h3>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-xs text-lavender truncate">
                      Plan a target build and equip it to highlight its pieces in Truck-kun&apos;s Shop.
                    </p>
                    <button
                      type="button"
                      onClick={() => setHowItWorksOpen((v) => !v)}
                      aria-expanded={howItWorksOpen}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-portal hover:text-cream transition-colors cursor-pointer shrink-0"
                    >
                      <svg
                        className={`w-3 h-3 transition-transform ${howItWorksOpen ? "rotate-90" : ""}`}
                        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                      >
                        <path d="M9 18l6-6-6-6" />
                      </svg>
                      <span>How it works</span>
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!isSignedIn && onRequestLogin && (
                  <button
                    type="button"
                    onClick={onRequestLogin}
                    className="hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-lg bg-gold/15 border border-gold/60 text-gold hover:bg-gold/25 font-bold text-xs cursor-pointer"
                  >
                    Log in to sync
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Deck Builder"
                  title="Close (Esc)"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-panel border border-plum/65 text-cream hover:bg-panel-raised hover:border-gold hover:text-gold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {howItWorksOpen && (
              <p className="mt-2 rounded-lg bg-[#120C29] border border-plum/40 px-3 py-2 text-xs text-lavender leading-relaxed">
                Design a target loadout in any of the 3 slots (or load a recommended deck), then click <b className="text-gold">Equip</b>. Pieces from your equipped deck are badged <b className="text-gold">★ REC</b> in the shop so you can spot them fast. Equipping a deck only highlights items—it never grants free gear. Combined items in your deck also highlight their crafting components until you merge them.
              </p>
            )}

            {/* 3 Deck slot tabs (name or "Empty slot", small star icon only on equipped) */}
            <div className="mt-2.5 grid grid-cols-3 gap-2" role="tablist" aria-label="Deck slots">
              {slots.map((s, i) => {
                const isSelected = i === active;
                const isEq = i === equipped;
                const label = s?.name?.trim() || "Empty slot";
                return (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => { setActive(i); setConfirmDeck(null); setPostOpen(false); }}
                    className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs sm:text-sm border transition-colors cursor-pointer truncate ${
                      isSelected
                        ? "bg-gold text-[#1B1338] border-gold shadow-[0_2px_10px_rgba(255,201,77,0.3)]"
                        : "bg-panel/80 text-[#E8E1FA] border-plum/60 hover:bg-panel-raised hover:text-cream"
                    }`}
                  >
                    {isEq && (
                      <svg
                        className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-[#1B1338]" : "text-gold"}`}
                        viewBox="0 0 24 24" fill="currentColor" aria-label="Equipped"
                      >
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                      </svg>
                    )}
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </header>

          {/* INDEPENDENTLY SCROLLABLE TWO-COLUMN BODY */}
          <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
            {/* LEFT COLUMN: Search + Rotate icon + scrollable category chips + independently scrolling 40px Item List */}
            <div className="w-full md:w-[310px] lg:w-[340px] shrink-0 flex flex-col min-h-0 max-h-[38vh] md:max-h-none border-b md:border-b-0 md:border-r border-plum/35 bg-[#160F30]/60 p-3">
              <div className="shrink-0 flex items-center gap-1.5 mb-2">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search items…"
                  aria-label="Search items"
                  className="flex-1 min-w-0 bg-[#120C29] border border-plum/75 focus:border-gold rounded-lg px-3 py-1.5 text-xs sm:text-sm text-cream placeholder:text-muted focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setRotSteps((r) => (r + 1) % 4)}
                  title="Rotate, R / Shift+R"
                  aria-label="Rotate, R / Shift+R"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-panel border border-plum/75 hover:bg-panel-raised hover:border-gold text-cream text-xs font-black transition-colors cursor-pointer shrink-0"
                >
                  <svg className="w-4 h-4 text-gold" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                    <path d="M21 3v6h-6" />
                  </svg>
                  <span className="tabular-nums text-[11px]">{rotSteps * 90}°</span>
                </button>
              </div>

              {/* Single scrollable row of category filter chips */}
              <div
                className="shrink-0 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-2 mb-1.5 deck-chips-scroll"
                role="tablist"
                aria-label="Item categories"
              >
                {PALETTE_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={category === c.id}
                    onClick={() => setCategory(c.id)}
                    className={`shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                      category === c.id
                        ? "bg-gold text-[#1B1338] border-gold"
                        : "bg-[#120C29] text-lavender border-plum/55 hover:bg-panel hover:text-cream"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              {/* Independently scrollable Item List */}
              <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
                {palette.map((d) => {
                  const selected = paletteDef === d.id;
                  const rHex = RARITY_BORDER_HEX[d.rarity] || "#8B7BB8";
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => { if (justDraggedRef.current) { justDraggedRef.current = false; return; } setPaletteDef(selected ? null : d.id); }}
                      onPointerDown={(ev) => beginBuilderDrag({ kind: "palette", defId: d.id, fromIdx: -1, rot: rotSteps }, ev)}
                      onMouseEnter={(ev) => { setTipDef(d); setTipXY({ x: ev.clientX, y: ev.clientY }); }}
                      onMouseMove={(ev) => setTipXY({ x: ev.clientX, y: ev.clientY })}
                      onMouseLeave={() => setTipDef((cur) => (cur?.id === d.id ? null : cur))}
                      style={{ borderColor: selected ? "#FFC94D" : rHex }}
                      className={`w-full flex items-center gap-2.5 p-1.5 rounded-xl text-left border transition-colors cursor-grab active:cursor-grabbing ${
                        selected
                          ? "bg-gold/20 text-cream ring-1 ring-gold"
                          : "bg-[#120C29]/90 text-cream hover:bg-panel/90"
                      }`}
                    >
                      <span
                        className="w-10 h-10 shrink-0 rounded-lg bg-[#1B1338] border flex items-center justify-center p-1 overflow-hidden"
                        style={{ borderColor: `${rHex}99` }}
                      >
                        <ItemIcon def={d} />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-cream truncate">{d.name}</span>
                          {d.recipeOnly && (
                            <span className="px-1 py-0.5 rounded bg-aurora/30 border border-[#C4A0FF]/60 text-[#E0CCFF] text-[11px] font-black leading-none shrink-0">
                              CRAFT
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-lavender tabular-nums">
                          <span>{d.w}×{d.h}</span>
                          <span className="text-plum">·</span>
                          <span className="text-gold font-bold">{d.price}g</span>
                          <span className="text-plum">·</span>
                          <span className="capitalize text-[11px]" style={{ color: rHex }}>{d.rarity}</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
                {palette.length === 0 && (
                  <p className="text-xs text-lavender italic text-center py-6">No items match your filter.</p>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Recommended deck cards, larger centered grid, hint, and build summary (scrolls independently) */}
            <div className="flex-1 min-w-0 min-h-0 overflow-y-auto p-4 space-y-3.5">
              {/* Recommended & Community Builds */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#120C29] border border-plum/50" role="tablist" aria-label="Build browser">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={browseTab === "official"}
                      onClick={() => setBrowseTab("official")}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-black transition-colors cursor-pointer ${
                        browseTab === "official" ? "bg-gold text-[#1B1338]" : "text-lavender hover:text-cream"
                      }`}
                    >
                      Recommended ({PRESET_DECKS.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={browseTab === "community"}
                      onClick={() => { setBrowseTab("community"); if (!communityDecks.length && onRefreshCommunity) onRefreshCommunity(); }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-black transition-colors cursor-pointer ${
                        browseTab === "community" ? "bg-portal text-[#1B1338]" : "text-lavender hover:text-cream"
                      }`}
                    >
                      Community ({communityDecks.length})
                    </button>
                  </div>
                  {browseTab === "community" && onRefreshCommunity ? (
                    <button
                      type="button"
                      onClick={onRefreshCommunity}
                      disabled={communityLoading}
                      className="text-[11px] font-bold text-portal hover:text-cream disabled:opacity-50 cursor-pointer"
                    >
                      {communityLoading ? "Loading…" : "Refresh"}
                    </button>
                  ) : (
                    <span className="text-[11px] text-muted">Load a starter blueprint</span>
                  )}
                </div>

                {browseTab === "community" && communityLoading && communityDecks.length === 0 ? (
                  <p className="text-xs text-lavender py-3 text-center">Loading community builds…</p>
                ) : shownDecks.length === 0 ? (
                  <div className="rounded-xl bg-[#120C29]/75 border border-dashed border-plum/45 px-3 py-4 text-center text-xs text-lavender">
                    No community builds posted yet — design a build below and click <b className="text-portal">Post build</b> to be the first!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {shownDecks.map((preset) => {
                      const keyDefs = Array.from(new Set(preset.items.map((it) => it.defId)))
                        .slice(0, 4)
                        .map((id) => defById(id))
                        .filter(Boolean);
                      const isCommunity = browseTab === "community";
                      return (
                        <div
                          key={preset.id}
                          title={preset.desc || `${preset.name} — Made by: ${preset.authorName}`}
                          className="min-w-0 overflow-hidden rounded-xl bg-panel/65 border border-plum/50 p-2.5 flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <span className="font-bold text-xs text-cream truncate">{preset.name}</span>
                            <span className="text-[11px] font-black text-gold tabular-nums shrink-0">~{deckCost(preset.items)}g</span>
                          </div>
                          <p className="text-[11px] font-semibold truncate text-lavender">
                            Made by:{" "}
                            <span className={isCommunity ? "text-portal font-bold" : "text-gold/90 font-bold"}>
                              {preset.authorName}
                            </span>
                          </p>
                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <div className="flex items-center gap-1 min-w-0">
                              {keyDefs.map((kd) => (
                                <span key={kd.id} title={kd.name} className="w-6 h-6 shrink-0 rounded bg-[#120C29] border border-plum/45 flex items-center justify-center p-0.5 overflow-hidden">
                                  <ItemIcon def={kd} />
                                </span>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => requestLoadDeck(preset)}
                              className="px-2.5 py-1 rounded-lg bg-panel-raised border border-plum/80 hover:bg-aurora hover:border-gold text-[11px] font-black text-cream transition-colors cursor-pointer shrink-0"
                            >
                              Load
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {postMsg && (
                  <p role="status" className={`mt-2 text-xs font-bold ${postMsg.isError ? "text-danger-soft" : "text-heal"}`}>
                    {postMsg.text}
                  </p>
                )}

                {/* Inline confirmation banner before overwriting a non-empty deck */}
                {confirmDeck && (
                  <div role="alert" className="mt-2 rounded-xl bg-danger/15 border border-sakura/70 px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-cream">
                      Overwrite <b className="text-gold">{slot?.name?.trim() || `Deck ${active + 1}`}</b> ({items.length} item{items.length === 1 ? "" : "s"}) with <b className="text-portal">{confirmDeck.name}</b>?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => loadDeckImmediate(confirmDeck)}
                        className="px-3 py-1 rounded-lg btn-primary text-xs font-black cursor-pointer"
                      >
                        Overwrite
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeck(null)}
                        className="px-2.5 py-1 rounded-lg bg-panel border border-plum text-xs font-bold text-cream hover:bg-panel-raised cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Deck name + centered larger Backpack Grid */}
              <div className="rounded-xl bg-[#120C29]/80 border border-plum/45 p-3.5">
                <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
                  <input
                    value={slot?.name ?? ""}
                    placeholder={`Deck ${active + 1} name`}
                    aria-label="Deck name"
                    onChange={(e) => onSlotChange(active, slot ? { ...slot, name: e.target.value } : { name: e.target.value, items: [] })}
                    className="bg-[#1B1338] border border-plum/75 focus:border-gold rounded-lg px-3 py-1.5 flex-1 min-w-[140px] sm:flex-none sm:w-52 font-bold text-sm text-cream placeholder:text-muted focus:outline-none"
                  />
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="px-2 py-0.5 rounded-md bg-panel border border-plum/50 text-[#D8CFF2] tabular-nums">
                      {items.length} item{items.length === 1 ? "" : "s"}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-panel border border-gold/50 text-gold tabular-nums">
                      <GameIcon name="coins" className="w-3 h-3" />
                      ~{totalGold}g
                    </span>
                  </div>
                </div>

                <div
                  ref={gridRef}
                  className="bp-grid deck-bp-grid w-full max-w-[490px] mx-auto"
                  onMouseLeave={() => setHoverCell(null)}
                >
                  {Array.from({ length: ROWS * COLS }, (_, i) => {
                    const x = i % COLS, y = Math.floor(i / COLS), k = `${x},${y}`;
                    const pStatus = previewCells.get(k);
                    const cellPreviewCls = pStatus === true ? " valid" : pStatus === false ? " invalid" : "";
                    return (
                      <button
                        key={i}
                        type="button"
                        aria-label={`Cell ${x + 1},${y + 1}`}
                        onMouseEnter={() => setHoverCell({ x, y })}
                        onClick={() => placeAt(x, y)}
                        className={`bp-cell w-full h-full cursor-pointer${cellPreviewCls}`}
                      />
                    );
                  })}

                  {items.map((it, idx) => {
                    const def = defById(it.defId);
                    const { w, h } = dimsOf(def, it.rot);
                    const isBeingDragged = dragGhost?.fromIdx === idx;
                    const handlers = {
                      onPointerDown: (ev: ReactPointerEvent) => beginBuilderDrag({ kind: "move", defId: it.defId, fromIdx: idx, rot: it.rot }, ev),
                      onClick: (ev: ReactMouseEvent) => { ev.stopPropagation(); if (justDraggedRef.current) { justDraggedRef.current = false; return; } removeAt(idx); },
                      onContextMenu: (ev: ReactMouseEvent) => { ev.preventDefault(); rotateItemAt(idx); },
                      onMouseEnter: (ev: ReactMouseEvent) => {
                        if (typeof window !== "undefined" && window.matchMedia?.("(hover: none), (pointer: coarse)").matches) return;
                        setTipDef(def); setTipXY({ x: ev.clientX, y: ev.clientY });
                      },
                      onMouseMove: (ev: ReactMouseEvent) => {
                        if (typeof window !== "undefined" && window.matchMedia?.("(hover: none), (pointer: coarse)").matches) return;
                        setTipXY({ x: ev.clientX, y: ev.clientY });
                      },
                      onMouseLeave: () => setTipDef((cur) => (cur?.id === def.id ? null : cur)),
                    };
                    const title = `${def.name} — drag to move, click to remove, right-click to rotate`;
                    if (def.mask) {
                      const cells = cellsOf({ defId: it.defId, x: it.x, y: it.y, rot: it.rot });
                      const minX = Math.min(...cells.map((c) => c.x)), maxX = Math.max(...cells.map((c) => c.x));
                      const minY = Math.min(...cells.map((c) => c.y)), maxY = Math.max(...cells.map((c) => c.y));
                      const bw = maxX - minX + 1, bh = maxY - minY + 1;
                      return (
                        <Fragment key={idx}>
                          {cells.map((c, ci) => (
                            <div
                              key={ci}
                              title={title}
                              className={`placed-item prep-placed-item rarity-${def.rarity} cursor-grab active:cursor-grabbing touch-none ${isBeingDragged ? "opacity-35" : ""}`}
                              style={{ left: (c.x * 100) / COLS + "%", top: (c.y * 100) / ROWS + "%", width: (100 / COLS) + "%", height: (100 / ROWS) + "%" }}
                              {...handlers}
                            />
                          ))}
                          <div
                            className={`placed-item-asset ${isBeingDragged ? "opacity-35" : ""}`}
                            style={{ left: (minX * 100) / COLS + "%", top: (minY * 100) / ROWS + "%", width: (bw * 100) / COLS + "%", height: (bh * 100) / ROWS + "%", ...footprintMaskStyle(cells, minX, minY, bw, bh) }}
                          >
                            <ItemIcon def={def} />
                          </div>
                        </Fragment>
                      );
                    }
                    return (
                      <div
                        key={idx}
                        title={title}
                        className={`placed-item prep-placed-item rarity-${def.rarity} cursor-grab active:cursor-grabbing touch-none ${isBeingDragged ? "opacity-35" : ""}`}
                        style={{ left: (it.x * 100) / COLS + "%", top: (it.y * 100) / ROWS + "%", width: (w * 100) / COLS + "%", height: (h * 100) / ROWS + "%" }}
                        {...handlers}
                      >
                        {(w > 1 || h > 1) && (
                          <span className="item-slot-grid" style={{ "--iw": w, "--ih": h } as CSSProperties} aria-hidden="true" />
                        )}
                        <ItemIcon def={def} />
                        {!isBeingDragged && <WeaponIdle id={def.id} x={it.x} y={it.y} />}
                      </div>
                    );
                  })}

                  {/* Grid-snapped drag/place ghost (green when valid, red when invalid) */}
                  {activePreview && (() => {
                    const gdef = defById(activePreview.defId);
                    const gdims = dimsOf(gdef, activePreview.rot);
                    const ghostCls = `snap-ghost ${previewValid ? "snap-ghost-valid" : "snap-ghost-invalid"}`;
                    if (gdef.mask) {
                      const cells = maskOf(gdef, activePreview.rot).map(([dx, dy]) => ({ x: activePreview.cell.x + dx, y: activePreview.cell.y + dy }));
                      const minX = Math.min(...cells.map((c) => c.x)), maxX = Math.max(...cells.map((c) => c.x));
                      const minY = Math.min(...cells.map((c) => c.y)), maxY = Math.max(...cells.map((c) => c.y));
                      const bw = maxX - minX + 1, bh = maxY - minY + 1;
                      return (
                        <div
                          className={ghostCls}
                          style={{ left: (minX * 100) / COLS + "%", top: (minY * 100) / ROWS + "%", width: (bw * 100) / COLS + "%", height: (bh * 100) / ROWS + "%", ...footprintMaskStyle(cells, minX, minY, bw, bh) }}
                          aria-hidden="true"
                        >
                          <ItemIcon def={gdef} />
                        </div>
                      );
                    }
                    return (
                      <div
                        className={ghostCls}
                        style={{ left: (activePreview.cell.x * 100) / COLS + "%", top: (activePreview.cell.y * 100) / ROWS + "%", width: (gdims.w * 100) / COLS + "%", height: (gdims.h * 100) / ROWS + "%" }}
                        aria-hidden="true"
                      >
                        <ItemIcon def={gdef} />
                      </div>
                    );
                  })()}
                </div>

                <p className="text-[11px] text-lavender/90 text-center mt-2">
                  {paletteDef
                    ? `Placing ${defById(paletteDef).name} (${rotSteps * 90}°) — click a cell to place, R to rotate, click again to cancel.`
                    : "Drag to place. Click an item to remove. Right-click to rotate."}
                </p>
              </div>

              {/* Build summary: synergies as chips, estimated DPS, Block */}
              <PrepBuildSummary placed={placedView} />
            </div>
          </div>

          {/* Inline Post Build drawer above sticky footer */}
          {postOpen && onPostBuild && (
            <form
              onSubmit={(e) => { e.preventDefault(); void submitPostBuild(); }}
              className="shrink-0 px-5 py-2.5 border-t border-portal/45 bg-[#120C29] flex items-center gap-2.5 flex-wrap"
            >
              <span className="text-xs font-bold text-lavender shrink-0">
                Made by: <b className="text-portal">{authorName}</b>
              </span>
              <input
                value={postDesc}
                onChange={(e) => setPostDesc(e.target.value)}
                placeholder="Short strategy tip (optional)"
                maxLength={140}
                aria-label="Build description"
                className="flex-1 min-w-[180px] bg-[#1B1338] border border-plum/75 focus:border-portal rounded-lg px-3 py-1.5 text-xs text-cream placeholder:text-muted focus:outline-none"
              />
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="submit"
                  disabled={postBusy || items.length === 0}
                  className="px-3.5 py-1.5 rounded-lg bg-portal text-void hover:bg-[#7FF2E6] font-black text-xs cursor-pointer disabled:opacity-50"
                >
                  {postBusy ? "Posting…" : "Publish build"}
                </button>
                <button
                  type="button"
                  onClick={() => setPostOpen(false)}
                  className="px-2.5 py-1.5 rounded-lg bg-panel border border-plum/70 text-xs font-bold text-cream hover:bg-panel-raised cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* STICKY FOOTER (always visible at 1366x768 & 1920x1080) */}
          <footer className="shrink-0 px-5 py-3 border-t border-plum/35 bg-[#150E2E]/95 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-xs text-lavender">
              <span className="font-bold text-cream">{slot?.name?.trim() || "Empty slot"}</span>
              <span className="text-plum">·</span>
              <span className="tabular-nums">{items.length} item{items.length === 1 ? "" : "s"}</span>
              <span className="text-plum">·</span>
              <span className="text-gold font-bold tabular-nums">~{totalGold}g</span>
            </div>
            <div className="flex items-center gap-2">
              {slot && (
                <button
                  type="button"
                  onClick={() => { onSlotChange(active, null); setConfirmDeck(null); setPostOpen(false); playSfx("back", { volume: 0.3 }); }}
                  className="px-3.5 py-2 rounded-xl bg-panel border border-plum/75 hover:bg-panel-raised hover:border-sakura text-xs sm:text-sm font-bold text-cream transition-colors cursor-pointer"
                >
                  Clear slot
                </button>
              )}
              {onPostBuild && (
                <button
                  type="button"
                  onClick={() => { setPostOpen((v) => !v); setPostMsg(null); }}
                  disabled={!items.length}
                  title="Share this build with other players in Community Builds"
                  className="px-3.5 py-2 rounded-xl bg-panel border border-portal/70 text-portal hover:bg-portal/15 text-xs sm:text-sm font-black transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  Post build
                </button>
              )}
              <button
                type="button"
                onClick={() => { onEquip(active); playSfx("confirm", { volume: 0.4 }); }}
                disabled={!slot?.items.length || equipped === active}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-primary font-black text-xs sm:text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {equipped === active && (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                )}
                <span>{equipped === active ? "Equipped" : "Equip this deck"}</span>
              </button>
            </div>
          </footer>

          {/* Floating cursor ghost when dragging outside the grid */}
          {dragGhost && !dragGhost.cell && (
            <div className="fixed z-[115] pointer-events-none" style={{ left: dragGhost.x, top: dragGhost.y, transform: "translate(-50%,-50%)" }}>
              <span className="w-12 h-12 rounded-xl bg-panel/90 border-2 border-gold flex items-center justify-center p-1.5 shadow-xl">
                <ItemIcon def={defById(dragGhost.defId)} />
              </span>
            </div>
          )}

          {/* Hover tooltip with full item stats */}
          {tipDef && !dragGhost && (() => {
            const pos = clampTooltipPos(tipXY.x, tipXY.y);
            const fpCells = maskOf(tipDef, 0);
            const fpDims = dimsOf(tipDef, 0);
            const filled = new Set(fpCells.map(([x, y]) => `${x},${y}`));
            return (
              <div className="item-tooltip deck-item-tooltip" aria-hidden="true" style={{ left: pos.left, top: pos.top }}>
                <div className="flex items-center gap-2">
                  <span className="w-9 h-9 rounded-lg bg-[#120C29] border border-plum/50 flex items-center justify-center p-1 shrink-0">
                    <ItemIcon def={tipDef} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-black leading-tight text-cream">{tipDef.name}</p>
                    <p className="text-[11px] text-[#D8CFF2]">{metaLine(tipDef)} · {tipDef.w}×{tipDef.h} · {tipDef.rarity}</p>
                  </div>
                </div>
                <div className="mt-1.5" aria-hidden="true">
                  <div style={{ display: "grid", gridTemplateColumns: `repeat(${fpDims.w}, 12px)`, gap: 2 }}>
                    {Array.from({ length: fpDims.w * fpDims.h }, (_, i) => {
                      const fx = i % fpDims.w, fy = Math.floor(i / fpDims.w);
                      return <span key={i} style={{ width: 12, height: 12, borderRadius: 2 }} className={filled.has(`${fx},${fy}`) ? "bg-gold border border-ink" : "bg-white/10 border border-white/25"} />;
                    })}
                  </div>
                </div>
                <p className="text-xs mt-1.5 leading-snug text-cream/95">{tipDef.desc}</p>
                {tipDef.type === "weapon" && (
                  <p className="text-gold text-xs font-semibold mt-1">{weaponStatLine(tipDef)}</p>
                )}
                <p className="text-xs text-[#D8CFF2] mt-1">
                  Buy {tipDef.price}g · Sell {sellPriceOf(tipDef)}g{tipDef.sockets ? ` · ${tipDef.sockets} socket(s)` : ""}
                </p>
              </div>
            );
          })()}
        </div>
      </div>
    </>
  );
}

export default function App() {
  const [gold, setGold] = useState(() => goldForRound(1)); // rebalanced start gold (round 1 income)
  const [rerollsUsedThisRound, setRerollsUsedThisRound] = useState(0);
  const [customerFreeUsed, setCustomerFreeUsed] = useState(false); // Customer Card adaptation: first buy free per round
  const [round, setRound] = useState(1);
  const [lives, setLives] = useState(RUN_MAX_HP); // run HP pool (was 5 hearts): losses deal round-scaled damage, wins restore a little
  const [wins, setWins] = useState(0);
  const [phase, setPhase] = useState("shop"); // shop | battle | result
  const [placed, setPlaced] = useState<PlacedItem[]>(() => startingBackpack(0).placed); // starter bag (4x3) + starter dagger
  const [stash, setStash] = useState<StashItem[]>(() => startingBackpack(0).stash);
  const [shop, setShop] = useState<ShopSlot[]>(() => makeShop(() => drawShopDefForRound(1, 12)));
  const [tradeOffer, setTradeOffer] = useState<TradeOffer | null>(null);
  const [moveBagsMode, setMoveBagsMode] = useState(false);
  const [held, setHeld] = useState<HeldItem | null>(null);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [hoverDef, setHoverDef] = useState<ItemDef | null>(null); // item def for the floating tooltip card
  const [hoverBuyPrice, setHoverBuyPrice] = useState<number | null>(null); // shop-slot price override for the tooltip (sale/free)
  const [hoverNoPrices, setHoverNoPrices] = useState(false); // hide Buy/Sell line (enemy-grid tooltips)
  const [hoverStats, setHoverStats] = useState<WeaponStats | null>(null); // resolved weapon stats override for the tooltip
  const [tipPos, setTipPos] = useState({ x: 16, y: 16 }); // mouse client coords for tooltip anchoring
  const [mobileTab, setMobileTab] = useState<"backpack" | "shop" | "kit">("backpack");
  const isTouchPrimary = (): boolean =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
    && window.matchMedia("(hover: none), (pointer: coarse)").matches;
  const trackTip = (ev: { clientX: number; clientY: number }): void => {
    if (isTouchPrimary()) return;
    setTipPos({ x: ev.clientX, y: ev.clientY });
  };
  const showTip = (def: ItemDef, ev?: { clientX: number; clientY: number }, buyPrice?: number | null, noPrices = false, stats: WeaponStats | null = null): void => {
    if (isTouchPrimary()) return;
    setHoverDef(def); setHoverBuyPrice(buyPrice ?? null); setHoverNoPrices(noPrices); setHoverStats(stats); if (ev) trackTip(ev);
  };
  const [mode, setMode] = useState("monster");
  const [opponent, setOpponent] = useState<CombatantDef>(() => makeMonster(1));
  const [, setOpponentLoading] = useState(false);
  const [ghostName, setGhostName] = useState("You");
  // Account session (Supabase Auth): login gates ranked Live 1v1 / Arena
  // when online is configured; solo modes stay guest-friendly.
  const [selectedCharId, setSelectedCharId] = useState<string>(() => loadSelectedCharacterId());
  const [charSelectOpen, setCharSelectOpen] = useState(false);
  const selectedChar = characterById(selectedCharId);
  const chooseCharacter = (id: string): void => {
    setSelectedCharId(characterById(id).id);
    saveSelectedCharacterId(id);
    playSfx("confirm", { volume: 0.4 });
  };
  const [authOpen, setAuthOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardRows, setLeaderboardRows] = useState<Profile[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const auth = useAuthSession((p) => { if (p?.display_name) setGhostName(p.display_name); });
  const liveDisplayName = auth.profile?.display_name || ghostName || "You";
  const openAuth = (reason: string | null = null): void => {
    setAuthReason(reason);
    setAuthOpen(true);
  };
  const closeAuth = (): void => {
    setAuthOpen(false);
    setAuthReason(null);
  };
  const requireLogin = (reason = "Log in to play ranked Live 1v1 and Arena Brawl."): boolean => {
    if (!supabaseConfigured || auth.userId) return true;
    setLivePanelOpen(false);
    setArenaPanelOpen(false);
    openAuth(reason);
    setNotice(reason);
    playSfx("denied", { volume: 0.3 });
    return false;
  };
  const loadLeaderboard = async (): Promise<void> => {
    setLeaderboardLoading(true);
    setLeaderboardError(null);
    try {
      const rows = await fetchLeaderboard(100);
      setLeaderboardRows(rows);
      if (!supabaseConfigured) setLeaderboardError("Online backend is not configured on this server.");
    } catch {
      setLeaderboardError("Could not load the leaderboard (is supabase/schema.sql applied?)");
    } finally {
      setLeaderboardLoading(false);
    }
  };
  const myLeaderboardPlace = auth.userId ? leaderboardRows.findIndex((r) => r.id === auth.userId) + 1 : 0;
  const [notice, setNotice] = useState("");
  const [screen, setScreen] = useState(() => (typeof window !== "undefined" && window.location.hash === "#game" ? "game" : "menu")); // menu | game (#game deep-link for screenshots/dev)
  const [recipesOpen, setRecipesOpen] = useState(false); // top-right recipe drawer
  const [deckData, setDeckData] = useState(() => loadDecks()); // Build Builder slots + equipped index (persisted)
  const [builderOpen, setBuilderOpen] = useState(false);
  const [communityDecks, setCommunityDecks] = useState<CommunityDeck[]>([]);
  const [communityLoading, setCommunityLoading] = useState(false);
  const loadCommunityDecks = async (): Promise<void> => {
    setCommunityLoading(true);
    try {
      setCommunityDecks(await fetchCommunityDecks());
    } finally {
      setCommunityLoading(false);
    }
  };
  const handlePostCommunityDeck = async (name: string, desc: string, items: DeckSlot["items"]) => {
    if (!requireLogin("Log in to publish builds to Community Builds.")) {
      return { ok: false, error: "Log in required to publish community builds.", source: "local" as const };
    }
    const res = await postCommunityDeck({
      authorId: auth.userId!,
      authorName: liveDisplayName,
      name,
      desc,
      items,
    });
    if (res.ok && res.deck) {
      setCommunityDecks((prev) => [res.deck!, ...prev.filter((d) => d.id !== res.deck!.id)]);
    }
    return res;
  };
  const [arenaChest, setArenaChest] = useState<string[] | null>(null); // Magic Chest reward choices after an arena win
  const [livePanelOpen, setLivePanelOpen] = useState(false);
  const [matchUi, setMatchUi] = useState<MatchState | null>(null);
  const [liveTransportKind, setLiveTransportKind] = useState("");
  const [prepSeconds, setPrepSeconds] = useState(SOLO_PREP_SECONDS);
  // Host-selectable multiplayer prep durations (20s/40s/1m), synced to guests.
  const [livePrepChoice, setLivePrepChoice] = useState(PREP_SECONDS);
  const [arenaPrepChoice, setArenaPrepChoice] = useState(PREP_SECONDS);
  const livePrepSecondsRef = useRef(PREP_SECONDS);
  const arenaPrepSecondsRef = useRef(PREP_SECONDS);
  const livePlayerIdRef = useRef("p" + Math.random().toString(36).slice(2, 10));
  const liveSessionRef = useRef<LiveMatchSession | null>(null);
  const liveTransportRef = useRef<LiveTransport | null>(null);
  const livePhaseRef = useRef<string>("lobby");
  const liveBattleRoundRef = useRef(0);
  const liveBattleKindRef = useRef<string>("monster");
  const appliedLiveRoundRef = useRef(1);
  const resultSentAtRef = useRef<number | null>(null);
  const liveRatingRecordedRef = useRef(false);
  const [arenaPanelOpen, setArenaPanelOpen] = useState(false);
  const [arenaUi, setArenaUi] = useState<ArenaState | null>(null);
  const [arenaTransportKind, setArenaTransportKind] = useState("");
  const arenaSessionRef = useRef<LiveArenaSession | null>(null);
  const arenaTransportRef = useRef<LiveTransport | null>(null);
  const arenaPhaseRef = useRef<string>("lobby");
  const arenaBattleRoundRef = useRef(0);
  const arenaAppliedRoundRef = useRef(1);
  const arenaBattleInfoRef = useRef<{ kind: string; partnerId: string | null; canonicalIsMe: boolean; ghostOf: string | null }>({ kind: "monster", partnerId: null, canonicalIsMe: true, ghostOf: null });
  const arenaResultSentAtRef = useRef<number | null>(null);
  const arenaRatingRecordedRef = useRef(false);
  const updateDeckSlot = (i: number, slot: DeckSlot | null): void => {
    const slots = [...deckData.slots]; slots[i] = slot;
    setDeckData({ slots, equipped: deckData.equipped }); saveDecks(slots, deckData.equipped);
  };
  const equipDeck = (i: number): void => {
    setDeckData({ slots: deckData.slots, equipped: i }); saveDecks(deckData.slots, i);
  };
  const equippedDeckIds = recommendedDefIds(deckData.slots[deckData.equipped], [...placed, ...stash].map((i) => i.defId));
  const [dismissedReadyKey, setDismissedReadyKey] = useState(""); // ready-recipe set the player answered "Later" to
  const [guideOpen, setGuideOpen] = useState(false); // top-right guide modal
  const [confirmLeaveMenuOpen, setConfirmLeaveMenuOpen] = useState(false);
  useDocumentKeydown(confirmLeaveMenuOpen, (ev: KeyboardEvent): void => {
    if (ev.key === "Escape") { ev.preventDefault(); setConfirmLeaveMenuOpen(false); }
  });
  const [menuPhoto, setMenuPhoto] = useState("loading"); // loading | ok | error — user's own menu-hut.jpg when present
  const [battlePaused, setBattlePaused] = useState(false);
  const [battleSpeed, setBattleSpeed] = useState(1);
  const [resultCardVisible, setResultCardVisible] = useState(false);
  const [pendingBonusGems, setPendingBonusGems] = useState<string[]>([]);
  const battleRef = useRef<Battle | null>(null);
  const [soundMuted, setSoundMutedState] = useState(() => isSoundMuted());
  const [soundVolumes, setSoundVolumesState] = useState<SoundVolumes>(() => getSoundVolumes());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const toggleSound = () => {
    const next = !soundMuted;
    setSoundMutedState(next); setSoundMuted(next);
    if (!next) playSfx("click");
  };
  initMusic(); // idempotent: starts the looping CC0 track on first gesture
  const changeVolume = (key: "master" | "ui" | "battle" | "music", value: number): void => {
    setSoundVolumesState(setSoundVolumes({ [key]: value }));
  };
  // ESC opens Settings only on the main menu (per design); the header/menu
  // gear button works everywhere. Held-item ESC (cancel drag) takes priority.
  const handleSettingsKey = (ev: KeyboardEvent): void => {
    if (ev.key !== "Escape" || screen !== "menu" || held) return;
    const t = ev.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return;
    setSettingsOpen((v) => !v);
  };
  useDocumentKeydown(true, handleSettingsKey);
  const recentGhostOwnersRef = useRef<string[]>([]); // last 3 ghost ownerIds fought in this run (anti-repeat)
  const seenAttacksRef = useRef<Set<number>>(new Set()); // attack ids already given sounds this battle
  const soundBattleRef = useRef<Battle | null>(null); // battle object the seen-set belongs to
  const stageRef = useRef<HTMLDivElement>(null);
  const playerBoardRef = useRef<HTMLDivElement>(null);
  const enemyBoardRef = useRef<HTMLDivElement>(null);
  const playerCharRef = useRef<HTMLDivElement>(null);
  const enemyCharRef = useRef<HTMLDivElement>(null);
  const [, setUiTick] = useState(0);
  const uidRef = useRef(1);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null); // {x,y} client coords while dragging an item
  const [dragOverStash, setDragOverStash] = useState(false); // dragging over the stash drop target
  const [dragOverSell, setDragOverSell] = useState(false); // dragging over the sell drop target
  const [dragOverTrade, setDragOverTrade] = useState(false); // dragging over Truck-kun's Trade Offer box
  const [hoveredBoardUid, setHoveredBoardUid] = useState<string | null>(null); // hovered placed item uid for synergy highlights
  const stashDropAtRef = useRef(0); // timestamp of a drag-drop onto the stash (guards the trailing click)
  const dragRef = useRef<{ pointerId: number | null; startX: number; startY: number; moved: boolean; isTouch: boolean }>({ pointerId: null, startX: 0, startY: 0, moved: false, isTouch: false });
  const inBattle = phase === "battle";
  const weapons = placedWeapons(placed);
  const battle = battleRef.current;
  const isLiveMode = mode === "live" || (mode === "arena" && arenaUi != null);
  const arenaMe = arenaUi?.localId ? arenaUi.players[arenaUi.localId] : undefined;
  const arenaLocked = !!arenaUi && arenaMe?.alive === true && arenaMe.lockedRound === arenaUi.round;

  // ---------- Held item ----------
  const pickUpFromStash = (uid: any): void => {
    if (inBattle || held) return;
    const it = stash.find((s) => s.uid === uid);
    if (!it) return;
    setStash(stash.filter((s) => s.uid !== uid));
    setHeld({ ...it, source: "stash", from: null });
    playSfx("pickup", { volume: 0.25 });
  };
  const pickUpFromBackpack = (uid: any): void => {
    if (inBattle || held) return;
    const item = placed.find((p) => p.uid === uid);
    if (!item) return;
    const def = defById(item.defId);
    if (isBagDef(def)) {
      const { inside, straddling } = itemsInsideBag(placed, item);
      const liftUids = new Set([item.uid, ...inside.map((it) => it.uid), ...straddling.map((it) => it.uid)]);
      const carried: CarriedItem[] = inside.map((it) => ({ item: it, dx: it.x - item.x, dy: it.y - item.y }));
      setPlaced(placed.filter((p) => !liftUids.has(p.uid)));
      if (straddling.length) {
        setStash((prev) => [
          ...prev,
          ...straddling.map((it) => ({ uid: it.uid, defId: it.defId, rot: it.rot, ...(it.sockets?.length ? { sockets: [...it.sockets] } : {}) })),
        ]);
        setNotice(`${straddling.length} straddling item(s) returned to your stash.`);
      }
      setHeld({
        uid: item.uid, defId: item.defId, rot: item.rot, carried, source: "backpack",
        from: { x: item.x, y: item.y, rot: item.rot, carried },
      });
      playSfx("pickup", { volume: 0.25 });
      return;
    }
    setPlaced(placed.filter((p) => p.uid !== uid));
    setHeld({ uid: item.uid, defId: item.defId, rot: item.rot, sockets: [...(item.sockets || [])], source: "backpack", from: { x: item.x, y: item.y, rot: item.rot, sockets: [...(item.sockets || [])] } });
    playSfx("pickup", { volume: 0.25 });
  };
  const cancelHeld = () => {
    if (!held) return;
    const h = held;
    const hdef = defById(h.defId);
    setHeld(null); setHover(null); setDragOverStash(false); setDragOverTrade(false);
    if (isBagDef(hdef)) {
      const carriedOrig = h.from?.carried ?? h.carried ?? [];
      if (h.from && canPlaceBagWithCarried(placed, h.defId, h.from.rot, h.from.x, h.from.y, carriedOrig)) {
        setPlaced([
          ...placed,
          { uid: h.uid, defId: h.defId, x: h.from.x, y: h.from.y, rot: h.from.rot },
          ...carriedOrig.map((c) => ({ ...c.item, x: h.from!.x + c.dx, y: h.from!.y + c.dy })),
        ]);
      } else {
        setStash([
          ...stash,
          ...(hdef.unsellable ? [] : [{ uid: h.uid, defId: h.defId, rot: h.from ? h.from.rot : h.rot }]),
          ...carriedOrig.map((c) => ({ uid: c.item.uid, defId: c.item.defId, rot: c.item.rot, ...(c.item.sockets?.length ? { sockets: [...c.item.sockets] } : {}) })),
        ]);
      }
      return;
    }
    if (h.from && canPlace(placed, h.defId, h.from.rot, h.from.x, h.from.y))
      setPlaced([...placed, { uid: h.uid, defId: h.defId, x: h.from.x, y: h.from.y, rot: h.from.rot, ...(h.from.sockets?.length ? { sockets: h.from.sockets } : {}) }]);
    else
      setStash([...stash, { uid: h.uid, defId: h.defId, rot: h.from ? h.from.rot : h.rot, ...((h.sockets || h.from?.sockets)?.length ? { sockets: h.sockets || h.from?.sockets } : {}) }]);
  };
  // Return the held item to the stash (un-places a backpack item). Used when
  // dragging an item onto the stash area, or clicking the stash while holding.
  const returnHeldToStash = () => {
    if (!held || inBattle) return;
    const h = held;
    const hdef = defById(h.defId);
    if (hdef.unsellable) {
      setNotice("Starter Backpack stays on the board.");
      playSfx("denied", { volume: 0.3 });
      cancelHeld();
      return;
    }
    const sockets = h.sockets || h.from?.sockets;
    const carried = h.carried || [];
    setHeld(null); setHover(null); setDragOverStash(false); setDragOverTrade(false);
    setStash([
      ...stash,
      { uid: h.uid, defId: h.defId, rot: h.from ? h.from.rot : h.rot, ...(sockets?.length ? { sockets: [...sockets] } : {}) },
      ...carried.map((c) => ({ uid: c.item.uid, defId: c.item.defId, rot: c.item.rot, ...(c.item.sockets?.length ? { sockets: [...c.item.sockets] } : {}) })),
    ]);
    playSfx("stash", { volume: 0.35 });
    if (h.source === "backpack") setNotice(`${hdef.name} returned to your stash.`);
  };
  // Right-click or Shift+Click any placed item to instantly move it to Stash.
  const quickStashItem = (uid: any): void => {
    if (inBattle || held) return;
    const item = placed.find((p) => p.uid === uid);
    if (!item || isBagDef(defById(item.defId))) return;
    setPlaced(placed.filter((p) => p.uid !== uid));
    setStash((prev) => [
      ...prev,
      { uid: item.uid, defId: item.defId, rot: item.rot, ...(item.sockets?.length ? { sockets: [...item.sockets] } : {}) },
    ]);
    setHoverDef(null);
    setHoveredBoardUid(null);
    playSfx("stash", { volume: 0.35 });
  };
  // One-click "Unpack All" — moves all non-bag items to Stash, keeping bags on the board.
  const unpackAllToStash = (): void => {
    if (inBattle || held) return;
    const nonBags = placedItems(placed);
    if (!nonBags.length) return;
    setPlaced(placedBags(placed));
    setStash((prev) => [
      ...prev,
      ...nonBags.map((it) => ({ uid: it.uid, defId: it.defId, rot: it.rot, ...(it.sockets?.length ? { sockets: [...it.sockets] } : {}) })),
    ]);
    setHoverDef(null);
    setHoveredBoardUid(null);
    playSfx("stash", { volume: 0.35 });
    setNotice(`Unpacked ${nonBags.length} item${nonBags.length === 1 ? "" : "s"} to your stash.`);
  };
  const isOverStash = (clientX: number, clientY: number): boolean =>
    document.elementFromPoint(clientX, clientY)?.closest?.("[data-stash-drop]") != null;
  const isOverSell = (clientX: number, clientY: number): boolean =>
    document.elementFromPoint(clientX, clientY)?.closest?.("[data-sell-drop]") != null;
  const isOverTrade = (clientX: number, clientY: number): boolean =>
    document.elementFromPoint(clientX, clientY)?.closest?.("[data-trade-drop]") != null;
  const acceptTradeWithHeld = (): void => {
    if (!tradeOffer || !held || inBattle) return;
    const wantDef = defById(tradeOffer.wantDefId);
    const giveDef = defById(tradeOffer.giveDefId);
    if (held.defId !== tradeOffer.wantDefId) {
      playSfx("denied", { volume: 0.35 });
      setNotice(`Truck-kun wants ${wantDef.name} for this trade.`);
      cancelHeld();
      return;
    }
    const returnedGems = (held.sockets || []).map((gemId) => ({ uid: uidRef.current++, defId: gemId, rot: 0 }));
    const returnedCarried = (held.carried || []).map((c) => ({
      uid: c.item.uid, defId: c.item.defId, rot: c.item.rot,
      ...(c.item.sockets?.length ? { sockets: [...c.item.sockets] } : {}),
    }));
    setHeld(null); setHover(null); setDragOverStash(false); setDragOverTrade(false);
    setStash([
      ...stash,
      ...returnedGems,
      ...returnedCarried,
      { uid: uidRef.current++, defId: tradeOffer.giveDefId, rot: 0 },
    ]);
    setTradeOffer(null);
    playSfx("buy");
    setNotice(`Traded ${wantDef.name} for ${giveDef.name}! Check your stash.`);
  };
  // ---------- Socketing (weapons AND armor/shields with sockets > 0) ----------
  const heldIsGem = held ? isGemDef(defById(held.defId)) : false;
  const heldSelfRecipe = held ? selfUpgradeRecipeFor(held.defId) : null;
  const weaponAtCell = (x: number, y: number): PlacedItem | undefined =>
    placed.find((p) => (defById(p.defId).sockets ?? 0) > 0 && cellsOf(p).some((c) => c.x === x && c.y === y));
  const twinAtCell = (x: number, y: number): PlacedItem | undefined =>
    held && heldSelfRecipe
      ? placed.find((p) => !isBagDef(defById(p.defId)) && p.defId === held.defId && cellsOf(p).some((c) => c.x === x && c.y === y))
      : undefined;
  const canSocketInto = (item?: PlacedItem | null): boolean =>
    !!item && heldIsGem && (item.sockets || []).length < (defById(item.defId).sockets ?? 0);
  // Dragging an item onto its identical twin merges them immediately (2x self-upgrade).
  const mergeTwinWithHeld = (target: PlacedItem): boolean => {
    if (!held || !heldSelfRecipe || target.defId !== held.defId) return false;
    const resDef = defById(heldSelfRecipe.result);
    if (!resDef) return false;
    const returnedGems = [...(held.sockets || []), ...(target.sockets || [])].map((g) => ({ uid: uidRef.current++, defId: g, rot: 0 }));
    const withoutTarget = placed.filter((p) => p.uid !== target.uid);
    const tryRots = [target.rot, 0, 1, 2, 3];
    const fitRot = tryRots.find((r) => canPlace(withoutTarget, resDef.id, r, target.x, target.y));
    const newUid = uidRef.current++;
    if (fitRot !== undefined) {
      setPlaced([...withoutTarget, { uid: newUid, defId: resDef.id, x: target.x, y: target.y, rot: fitRot }]);
      if (returnedGems.length) setStash((prev) => [...prev, ...returnedGems]);
      setNotice(`Merged 2× ${defById(held.defId).name} → ${resDef.name}!`);
    } else {
      setPlaced(withoutTarget);
      setStash((prev) => [...prev, ...returnedGems, { uid: newUid, defId: resDef.id, rot: 0 }]);
      setNotice(`Merged 2× ${defById(held.defId).name} → ${resDef.name} (sent to stash — needs ${resDef.w}×${resDef.h}).`);
    }
    setHeld(null); setHover(null); setDragOverStash(false); setDragOverTrade(false);
    playSfx("confirm");
    return true;
  };
  // Socket the held gem into a placed weapon (instead of placing it).
  const socketHeldInto = (weaponUid: any): boolean => {
    const target = placed.find((p) => p.uid === weaponUid);
    if (!held || !target || !canSocketInto(target)) return false;
    setPlaced(placed.map((p) => (p.uid === weaponUid ? { ...p, sockets: [...(p.sockets || []), held.defId] } : p)));
    setHeld(null); setHover(null);
    setNotice(`Socketed ${defById(held.defId).icon} into ${defById(target.defId).name}.`);
    playSfx("socket");
    return true;
  };
  // Click a socketed chip (or its ✕) to unsocket the gem back to the stash.
  const unsocketGem = (weaponUid: any, idx: number): void => {
    if (inBattle || held) return;
    const target = placed.find((p) => p.uid === weaponUid);
    if (!target?.sockets?.[idx]) return;
    const gemId = target.sockets[idx];
    setPlaced(placed.map((p) => (p.uid === weaponUid ? { ...p, sockets: (p.sockets || []).filter((_: string, i: number) => i !== idx) } : p)));
    setStash([...stash, { uid: uidRef.current++, defId: gemId, rot: 0 }]);
    playSfx("unsocket", { volume: 0.35 });
  };
  const sellHeld = () => {
    if (!held || inBattle) return;
    const hdef = defById(held.defId);
    if (hdef.unsellable) {
      playSfx("denied", { volume: 0.3 });
      setNotice("Starter Backpack cannot be sold.");
      return;
    }
    const extraToStash = [
      ...(held.sockets || []).map((g) => ({ uid: uidRef.current++, defId: g, rot: 0 })),
      ...(held.carried || []).map((c) => ({ uid: c.item.uid, defId: c.item.defId, rot: c.item.rot, ...(c.item.sockets?.length ? { sockets: [...c.item.sockets] } : {}) })),
    ];
    if (extraToStash.length) setStash((prev) => [...prev, ...extraToStash]);
    setGold(gold + sellPriceOf(hdef));
    playSfx("sell");
    setHeld(null); setHover(null); setDragOverStash(false); setDragOverTrade(false);
  };
  const rotateHeld = (dir = 1): void => {
    if (!held || inBattle) return;
    const hdef = defById(held.defId);
    if (isBagDef(hdef) && held.carried?.length) {
      const rotated = rotateCarriedWithBag(hdef, held.rot, held.carried, dir);
      setHeld({ ...held, rot: rotated.rot, carried: rotated.carried });
      return;
    }
    setHeld({ ...held, rot: (((held.rot + dir) % 4) + 4) % 4 });
  };
  // Auto-Swap on Drop: if a non-bag held item fits inside unlocked bag cells at (x, y)
  // and overlaps exactly 1 placed non-bag item, return that single displaced item.
  const swapTargetAt = (x: number, y: number): PlacedItem | null => {
    if (!held) return null;
    const hdef = defById(held.defId);
    if (isBagDef(hdef)) return null;
    const bCells = bagCellsOf(placed);
    const footKeys = new Set<string>();
    for (const [dx, dy] of maskOf(hdef, held.rot)) {
      const cx = x + dx, cy = y + dy;
      if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return null;
      const k = cx + "," + cy;
      if (!bCells.has(k)) return null;
      footKeys.add(k);
    }
    const overlaps = placedItems(placed).filter((p) => cellsOf(p).some((c) => footKeys.has(c.x + "," + c.y)));
    return overlaps.length === 1 ? overlaps[0] : null;
  };
  const tryPlaceAt = (x: number, y: number): void => {
    if (!held || inBattle) return;
    // A held gem placed onto a friendly weapon with a free socket sockets in.
    if (heldIsGem) {
      const target = weaponAtCell(x, y);
      if (target && canSocketInto(target)) { socketHeldInto(target.uid); return; }
    }
    // Dragging/clicking an item onto its identical twin merges 2x -> upgraded item.
    if (heldSelfRecipe) {
      const twin = twinAtCell(x, y);
      if (twin && mergeTwinWithHeld(twin)) return;
    }
    const hdef = defById(held.defId);
    if (isBagDef(hdef)) {
      const carried = held.carried || [];
      if (!canPlaceBagWithCarried(placed, held.defId, held.rot, x, y, carried)) {
        const el = document.getElementById("backpack-grid");
        if (el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
        return;
      }
      setPlaced([
        ...placed,
        { uid: held.uid, defId: held.defId, x, y, rot: held.rot },
        ...carried.map((c) => ({ ...c.item, x: x + c.dx, y: y + c.dy })),
      ]);
      playSfx("place", { volume: 0.4 });
      setHeld(null); setHover(null);
      return;
    }
    if (!canPlace(placed, held.defId, held.rot, x, y)) {
      // Auto-swap with a single overlapped item (Diablo / Backpack Battles style).
      const displaced = swapTargetAt(x, y);
      if (displaced) {
        const nextPlaced = [
          ...placed.filter((p) => p.uid !== displaced.uid),
          { uid: held.uid, defId: held.defId, x, y, rot: held.rot, ...((held.sockets || []).length ? { sockets: [...(held.sockets || [])] } : {}) },
        ];
        setPlaced(nextPlaced);
        setHeld({
          uid: displaced.uid,
          defId: displaced.defId,
          rot: displaced.rot,
          sockets: [...(displaced.sockets || [])],
          source: "backpack",
          from: null, // Escape/cancel sends displaced item safely to stash
        });
        playSfx("place", { volume: 0.4 });
        setNotice(`Swapped with ${defById(displaced.defId).name} — place it or press Esc to stash.`);
        return;
      }
      const el = document.getElementById("backpack-grid");
      if (el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
      return;
    }
    setPlaced([...placed, { uid: held.uid, defId: held.defId, x, y, rot: held.rot, ...((held.sockets || []).length ? { sockets: [...(held.sockets || [])] } : {}) }]);
    playSfx("place", { volume: 0.4 });
    setHeld(null); setHover(null);
  };

  // ---------- Drag & drop (pointer-based; click-to-place still works) ----------
  const cellFromClient = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const el = document.getElementById("backpack-grid");
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const x = Math.floor(((clientX - r.left) / r.width) * COLS);
    const y = Math.floor(((clientY - r.top) / r.height) * ROWS);
    return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
  };
  const beginDrag = (ev: ReactPointerEvent, pickup: () => void): void => {
    if (inBattle || held) return;
    setHoverDef(null);
    dragRef.current = { pointerId: ev.pointerId, startX: ev.clientX, startY: ev.clientY, moved: false, isTouch: ev.pointerType === "touch" };
    pickup();
  };
  const dragOnMove = (ev: PointerEvent): void => {
    const d = dragRef.current;
    if (ev.pointerId !== d.pointerId) return;
    if (!d.moved && Math.hypot(ev.clientX - d.startX, ev.clientY - d.startY) > (d.isTouch ? 10 : 6)) d.moved = true;
    if (d.moved) {
      // On touch screens, lift the floating drag ghost and drop target above the thumb so the player can see the target cell.
      const targetY = d.isTouch ? ev.clientY - 44 : ev.clientY;
      setDragPos({ x: ev.clientX, y: targetY });
      setHover(cellFromClient(ev.clientX, targetY));
      setDragOverStash(isOverStash(ev.clientX, targetY));
      setDragOverSell(isOverSell(ev.clientX, targetY));
      setDragOverTrade(!!tradeOffer && isOverTrade(ev.clientX, targetY));
    }
  };
  const dragOnUp = (ev: PointerEvent): void => {
    const d = dragRef.current;
    if (ev.pointerId !== d.pointerId) return;
    const wasDrag = d.moved;
    const wasTouch = d.isTouch;
    d.moved = false; d.pointerId = null; d.isTouch = false; setDragPos(null); setDragOverStash(false); setDragOverSell(false); setDragOverTrade(false);
    // If the browser cancels a touch gesture (e.g. scroll hijack), keep the item held so the player can tap a cell to place it.
    if (ev.type === "pointercancel" && wasTouch) return;
    if (!wasDrag) return; // plain click/tap: item stays held for tap-to-place
    const targetY = wasTouch ? ev.clientY - 44 : ev.clientY;
    if (tradeOffer && isOverTrade(ev.clientX, targetY)) {
      stashDropAtRef.current = Date.now();
      acceptTradeWithHeld();
      return;
    }
    if (isOverSell(ev.clientX, targetY)) {
      stashDropAtRef.current = Date.now();
      sellHeld();
      return;
    }
    if (isOverStash(ev.clientX, targetY)) {
      stashDropAtRef.current = Date.now(); // the click after this pointerup must not return it twice
      returnHeldToStash();
      return;
    }
    const cell = cellFromClient(ev.clientX, targetY);
    if (!held) return;
    const hdef = defById(held.defId);
    const fits = cell && (isBagDef(hdef)
      ? canPlaceBagWithCarried(placed, held.defId, held.rot, cell.x, cell.y, held.carried || [])
      : canPlace(placed, held.defId, held.rot, cell.x, cell.y));
    if (cell && (fits || (heldIsGem && canSocketInto(weaponAtCell(cell.x, cell.y))) || (heldSelfRecipe && !!twinAtCell(cell.x, cell.y)) || !!swapTargetAt(cell.x, cell.y))) tryPlaceAt(cell.x, cell.y);
    else if (!wasTouch) cancelHeld(); // on desktop, dropping outside returns to origin; on touch, keep held for tap-to-place
  };
  const dragOnBlur = (): void => {
    const d = dragRef.current;
    const wasDrag = d.moved;
    d.moved = false;
    d.pointerId = null;
    setDragPos(null);
    setDragOverStash(false);
    setDragOverSell(false);
    setDragOverTrade(false);
    if (wasDrag) cancelHeld();
  };
  useWindowPointerTracking(!!held, dragOnMove, dragOnUp, dragOnBlur);

  const handleHeldKey = (ev: KeyboardEvent): void => {
    if (!held || inBattle) return;
    if (ev.key === "r" || ev.key === "R") rotateHeld(ev.shiftKey ? -1 : 1);
    else if (ev.key === "q" || ev.key === "Q") rotateHeld(-1);
    if (ev.key === "Escape") cancelHeld();
  };
  useDocumentKeydown(!!held && !inBattle, handleHeldKey);

  // ---------- Loadout savestates: Ctrl+1/2/3 save, 1/2/3 revert ----------
  const handleLoadoutKey = (ev: KeyboardEvent): void => {
    if (ev.target && ((ev.target as HTMLElement).tagName === "INPUT" || (ev.target as HTMLElement).tagName === "TEXTAREA")) return;
    const slot = ["1", "2", "3"].includes(ev.key) ? ev.key : null;
    if (!slot) return;
    const keyName = `backpack-wars:loadout:${slot}`;
    if (ev.ctrlKey || ev.metaKey) {
      ev.preventDefault();
      try { localStorage.setItem(keyName, JSON.stringify({ placed, stash })); } catch { /* ignore */ }
      setNotice(`Loadout ${slot} saved (Ctrl+${slot} / ${slot}).`);
      return;
    }
    let data: any = null;
    try { data = JSON.parse(localStorage.getItem(keyName) || "null"); } catch { /* data stays null */ }
    if (!data || !Array.isArray(data.placed)) { setNotice(`No loadout saved in slot ${slot} yet (Ctrl+${slot} to save).`); return; }
    const cleanPlaced = sanitizeLayout(data.placed);
    if (!cleanPlaced) { setNotice(`Loadout ${slot} is invalid — not loaded.`); return; }
    if (held) { setNotice("Put back the held item before loading a loadout."); return; }
    setPlaced(cleanPlaced);
    setStash((Array.isArray(data.stash) ? data.stash : []).filter((s: any) => s && defById(s.defId)));
    setNotice(`↩Loadout ${slot} loaded.`);
  };
  useDocumentKeydown(true, handleLoadoutKey);

  // ---------- Recipes ----------
  const doMerge = (recipe: Recipe): void => {
    if (inBattle || held) return;
    const res = applyRecipe(stash, placed, recipe, () => uidRef.current++);
    if (!res) return;
    setStash(res.stash); setPlaced(res.placed);
    const rdef = defById(res.resultDefId);
    setNotice(`⚗Merged! ${rdef.icon} ${rdef.name} went to your stash.`);
    playSfx("confirm");
  };

  // ---------- Shop ----------
  const freeFirstBuyAvailable = hasFirstBuyFree(placed) && !customerFreeUsed;
  const currentRerollCost = rerollCostForCount(rerollsUsedThisRound);
  const buy = (idx: number): void => {
    if (inBattle) return;
    const slot = shop[idx];
    if (!slot || slot.sold) return;
    const def = defById(slot.defId);
    const { price, usedFree } = resolveBuyPrice(slot, freeFirstBuyAvailable);
    if (gold < price) return;
    if (usedFree) setCustomerFreeUsed(true);
    setGold(gold - price);
    playSfx("buy");
    // Buying clears any reserve on the slot; the slot stays sold until rerolled.
    setShop(shop.map((s, i) => (i === idx ? { ...s, sold: true, reserved: false } : s)));
    setStash([...stash, { uid: uidRef.current++, defId: def.id, rot: 0 }]);
  };
  const toggleReserve = (idx: number): void => {
    if (inBattle) return;
    playSfx("click", { volume: 0.35 });
    setShop(shop.map((s, i) => (i === idx && !s.sold ? { ...s, reserved: !s.reserved } : s)));
  };
  const reroll = () => {
    // Shop carries 3 items; reroll replaces every non-reserved slot (sold
    // slots refill, unwanted unsold items are replaced; Reserve keeps a slot).
    // Rerolling cancels any active Trade Offer (Backpack Battles rule).
    if (inBattle || gold < currentRerollCost || !shopHasRerollableSlot(shop)) return;
    setGold(gold - currentRerollCost);
    playSfx("click");
    setRerollsUsedThisRound(rerollsUsedThisRound + 1);
    const bagTiles = bagCellsOf(placed).size;
    const nextShop = upgradeShopSlots(rerollShopSlots(shop, () => drawShopDefForRound(round, bagTiles)), placed);
    setShop(nextShop);
    if (tradeOffer) {
      setTradeOffer(null);
      setNotice("Rerolled shop — Truck-kun withdrew the trade offer.");
    }
  };

  // ---------- Opponents & ghosts ----------
  const fightMonster = () => {
    if (inBattle || mode === "arena" || mode === "live") return;
    setOpponent(makeMonster(round)); setMode("monster"); setNotice("");
  };
  const resetRunState = (): void => {
    setShop(makeShop(() => drawShopDefForRound(1, 12)));
    setTradeOffer(null);
    setRerollsUsedThisRound(0); setCustomerFreeUsed(false);
    setLives(RUN_MAX_HP); setWins(0); setRound(1); setGold(goldForRound(1));
    const start = startingBackpack(uidRef.current++);
    recentGhostOwnersRef.current = [];
    setPlaced(start.placed); setStash(start.stash); setHeld(null); setHoverDef(null);
    setPrepSeconds(SOLO_PREP_SECONDS);
  };
  // ---------- Live Arena (last player standing, 2-4 players) ----------
  const startArenaBattle = (state: ArenaState): void => {
    const round = state.round;
    const localId = state.localId ?? "";
    const session = arenaSessionRef.current;
    const myBuild = session?.myBuild(round) ?? startingBackpack(0).placed;
    const pairing = pairingsForRound(session?.aliveIds ?? [], round).find((pr) => pr.a === localId || pr.b === localId)
      ?? { kind: "monster" as const, a: localId, b: null, ghostOf: null };
    const roundHp = playerMaxHpForRound(round);
    if (pairing.kind === "pvp" && pairing.b) {
      // Canonical orientation: lower sorted id (pairing.a) is battle.player on both clients.
      const canonicalPlaced = session?.buildFor(pairing.a, round) ?? startingBackpack(0).placed;
      const otherPlaced = session?.buildFor(pairing.b, round) ?? startingBackpack(0).placed;
      const oppDef = combatantFromPlaced(otherPlaced, {
        name: pairing.b === localId ? (ghostName || "You") : (state.players[pairing.b]?.name || "Opponent"),
        icon: "GH", maxHp: roundHp,
      });
      arenaBattleInfoRef.current = { kind: "pvp", partnerId: pairing.b, canonicalIsMe: pairing.a === localId, ghostOf: null };
      setOpponent(oppDef);
      battleRef.current = createBattle(canonicalPlaced, oppDef, { seed: seedForArenaPvP(state.code, round), playerMaxHp: roundHp });
    } else if (pairing.kind === "ghost" && pairing.ghostOf) {
      const ghostBuild = session?.buildFor(pairing.ghostOf, round) ?? startingBackpack(0).placed;
      const oppDef = combatantFromPlaced(ghostBuild, {
        name: `${state.players[pairing.ghostOf]?.name || "Opponent"} (ghost)`,
        icon: "GH", maxHp: roundHp,
      });
      arenaBattleInfoRef.current = { kind: "ghost", partnerId: pairing.ghostOf, canonicalIsMe: true, ghostOf: pairing.ghostOf };
      setOpponent(oppDef);
      battleRef.current = createBattle(myBuild, oppDef, { seed: seedForArenaPvP(state.code, round), playerMaxHp: roundHp });
    } else {
      const opp = makeMonster(round, mulberry32(seedForArenaMonsterBattle(state.code, round, localId)));
      arenaBattleInfoRef.current = { kind: "monster", partnerId: null, canonicalIsMe: true, ghostOf: null };
      setOpponent(opp);
      battleRef.current = createBattle(myBuild, opp, { seed: seedForArenaMonsterBattle(state.code, round, localId), playerMaxHp: roundHp });
    }
    setBattlePaused(false); setBattleSpeed(1); setResultCardVisible(false); setPendingBonusGems([]);
    setPhase("battle");
    setUiTick((t) => t + 1);
  };
  const syncArenaState = (state: ArenaState): void => {
    const prevPhase = arenaPhaseRef.current;
    const session = arenaSessionRef.current;
    if (state.phase === "battle" && arenaBattleRoundRef.current !== state.round && session?.amAlive) {
      arenaBattleRoundRef.current = state.round;
      startArenaBattle(state);
    }
    if (state.phase === "prep") {
      if (state.round < arenaAppliedRoundRef.current) {
        arenaAppliedRoundRef.current = state.round;
        arenaBattleRoundRef.current = 0;
        resetRunState();
        setPrepSeconds(arenaPrepSecondsRef.current);
        battleRef.current = null;
        setPhase("shop");
      } else if (state.round > arenaAppliedRoundRef.current) {
        arenaAppliedRoundRef.current = state.round;
        const entered = shopEnteredEffects(placed);
        const bagTiles = bagCellsOf(placed).size;
        setShop(upgradeShopSlots(carryReservedShop(shop, () => drawShopDefForRound(state.round, bagTiles)), placed));
        setTradeOffer(rollTradeOffer(placed, stash, state.round));
        setRerollsUsedThisRound(0); setCustomerFreeUsed(false);
        setRound(state.round);
        setGold((g) => g + goldForRound(state.round) + entered.gold);
        if (entered.gems.length) setStash((prev) => [...prev, ...entered.gems.map((defId) => ({ uid: uidRef.current++, defId, rot: 0 }))]);
        setPrepSeconds(arenaPrepSecondsRef.current);
        battleRef.current = null;
        setPhase("shop");
      }
    }
    if (state.phase === "prep" && prevPhase === "match-end") {
      arenaRatingRecordedRef.current = false;
    }
    if (state.phase === "match-end" && prevPhase !== "match-end") {
      setPhase("result");
      playSfx(state.winnerId === state.localId ? "win" : "death");
      if (auth.userId && !arenaRatingRecordedRef.current) {
        arenaRatingRecordedRef.current = true;
        const myId = auth.userId;
        void recordArenaResult({
          matchId: state.matchId,
          myId,
          myName: liveDisplayName,
          participants: arenaStandings(state).map((p) => ({ id: p.id, place: p.place })),
        }).then((p) => { if (p) auth.setProfile(p); });
      }
    }
    arenaPhaseRef.current = state.phase;
  };
  const syncArenaRef = useRef(syncArenaState);
  syncArenaRef.current = syncArenaState;
  const startArenaRoom = async (codeRaw: string, role: "host" | "guest", name: string, prepSecondsChoice?: number): Promise<void> => {
    if (!requireLogin()) return;
    const code = normalizeRoomCode(codeRaw);
    if (!isValidRoomCode(code)) { setNotice("Invalid room code — use 4-6 letters/digits from the shared alphabet."); return; }
    arenaTransportRef.current?.close();
    liveTransportRef.current?.close();
    liveSessionRef.current = null;
    setMatchUi(null);
    resetRunState();
    setMode("arena"); setArenaChest(null);
    const playerId = auth.userId ?? livePlayerIdRef.current;
    const session = new LiveArenaSession({ code, playerId, name: auth.profile?.display_name || name || ghostName || "You", hostId: role === "host" ? playerId : undefined });
    arenaSessionRef.current = session;
    arenaAppliedRoundRef.current = 1;
    arenaBattleRoundRef.current = 0;
    arenaPhaseRef.current = session.state.phase;
    arenaResultSentAtRef.current = null;
    if (role === "host") {
      arenaPrepSecondsRef.current = normalizePrepSeconds(prepSecondsChoice, arenaPrepChoice);
      setArenaPrepChoice(arenaPrepSecondsRef.current);
    } else {
      arenaPrepSecondsRef.current = PREP_SECONDS;
    }
    setArenaUi({ ...session.state });
    setPrepSeconds(arenaPrepSecondsRef.current);
    setOpponent({ ...makeMonster(1), name: "Waiting for players…", monogram: "…" } as CombatantDef);
    setScreen("game");
    setArenaPanelOpen(false);
    const transport = await createLiveTransport(code, playerId);
    arenaTransportRef.current = transport;
    setArenaTransportKind(transport.kind);
    transport.onMessage((msg: any) => {
      // Host-synced prep duration (hello/start carry it; guests adopt it).
      if ((msg?.type === "hello" || msg?.type === "start") && msg?.prepSeconds != null
        && typeof msg.from === "string" && msg.from === session.state.hostId
        && session.state.phase !== "match-end") {
        const v = normalizePrepSeconds(msg.prepSeconds, arenaPrepSecondsRef.current);
        arenaPrepSecondsRef.current = v;
        setArenaPrepChoice(v);
        if (!session.state.started || session.state.phase === "prep") setPrepSeconds(v);
      }
      const knownBefore = session.state.localId ? Object.keys(session.state.players) : [];
      const isNewHello = msg?.type === "hello" && typeof msg.from === "string" && msg.from !== playerId && !knownBefore.includes(msg.from);
      session.dispatch(msg);
      setArenaUi({ ...session.state });
      if (isNewHello) {
        const reply = session.hello(auth.profile?.display_name || name || ghostName || "You");
        if (reply) transport.send({ ...reply, prepSeconds: arenaPrepSecondsRef.current });
      }
      syncArenaRef.current(session.state);
    });
    transport.onPeerLeave((pid: string) => {
      if (session.state.phase !== "match-end") {
        session.dispatch({ type: "leave", from: pid });
        setArenaUi({ ...session.state });
        syncArenaRef.current(session.state);
      }
    });
    const hello = session.hello(auth.profile?.display_name || name || ghostName || "You");
    if (hello) transport.send({ ...hello, prepSeconds: arenaPrepSecondsRef.current });
    arenaRatingRecordedRef.current = false;
    playSfx("confirm");
  };
  const leaveArena = (): void => {
    const transport = arenaTransportRef.current;
    const session = arenaSessionRef.current;
    if (transport && session) { const m = session.leave(); transport.send(m); }
    transport?.close();
    arenaTransportRef.current = null;
    arenaSessionRef.current = null;
    setArenaUi(null);
    setArenaPanelOpen(false);
    setMode("monster");
    setOpponent(makeMonster(round));
    setNotice("Left the arena.");
  };
  const lockArenaBuild = (): void => {
    const session = arenaSessionRef.current;
    if (!session || inBattle || held) return;
    const msg = session.lock(placed);
    if (!msg) { setNotice("Place a weapon before locking your build."); playSfx("denied", { volume: 0.3 }); return; }
    arenaTransportRef.current?.send(msg);
    setArenaUi({ ...session.state });
    playSfx("confirm", { volume: 0.4 });
    syncArenaState(session.state);
  };
  const startArenaMatch = (): void => {
    const session = arenaSessionRef.current;
    if (!session) return;
    const msg = session.start();
    if (!msg) { setNotice("Need 2-4 players in the lobby before starting."); return; }
    arenaTransportRef.current?.send({ ...msg, prepSeconds: arenaPrepSecondsRef.current });
    setArenaUi({ ...session.state });
    syncArenaState(session.state);
  };
  const loadGhostOpponent = async (targetRound = round) => {
    if (inBattle || mode === "arena" || mode === "live") return;
    setOpponentLoading(true);
    try {
      const ghost = await fetchRandomGhost(targetRound, {
        excludeOwnerIds: recentGhostOwnersRef.current,
        myOwnerId: auth.userId ?? ownerId(),
      });
      if (ghost) {
        if (ghost.ownerId) {
          recentGhostOwnersRef.current = [
            ghost.ownerId,
            ...recentGhostOwnersRef.current.filter((id) => id !== ghost.ownerId),
          ].slice(0, 3);
        }
        setOpponent(ghost); setMode("ghost");
        setNotice(`Ghost of ${ghost.name} (★ ${ghost.rating}, round ${ghost.round}) — matched for round ${targetRound}.`);
      } else {
        setOpponent(makeMonster(targetRound)); setMode("monster");
        setNotice("No ghost builds found yet — fighting a monster instead. Play Adventure or save your build to seed Ghost Arena!");
      }
    } finally {
      setOpponentLoading(false);
    }
  };
  const saveMyGhost = async () => {
    if (!requireLogin("Log in to save and share your build across devices.")) return;
    if (!weapons.length) { setNotice("Place at least one weapon before saving a ghost."); return; }
    const layout = placed.map((p) => ({ defId: p.defId, x: p.x, y: p.y, rot: p.rot, ...((p.sockets || []).length ? { sockets: [...(p.sockets || [])] } : {}) }));
    const res = await saveGhost({
      ownerId: auth.userId ?? ownerId(),
      ownerName: liveDisplayName,
      round,
      rating: auth.profile?.rating ?? (1000 + wins * 15),
      layout,
    });
    setNotice(res.source === "supabase"
      ? `Ghost saved for Round ${round} (rolling 20-player stage pool)!`
      : `Ghost saved locally for Round ${round} (add Supabase keys in .env.local to share online).`);
  };

  // ---------- Battle ----------
  const startBattle = () => {
    if (inBattle || phase === "result" || held) return; // no weapon placed: default Bare Hands attack applies
    // Automatically snapshot each Adventure / Ghost Arena stage build into the
    // rolling 20-player per-round ghost pool so Ghost Arena stays populated and fair.
    if ((mode === "monster" || mode === "ghost") && weapons.length > 0) {
      const snapshotLayout = placed.map((p) => ({
        defId: p.defId,
        x: p.x,
        y: p.y,
        rot: p.rot,
        ...((p.sockets || []).length ? { sockets: [...(p.sockets || [])] } : {}),
      }));
      void recordAdventureStageGhost({
        ownerId: auth.userId ?? ownerId(),
        ownerName: liveDisplayName,
        round,
        rating: auth.profile?.rating ?? (1000 + wins * 15),
        layout: snapshotLayout,
      });
    }
    const roundHp = playerMaxHpForRound(round);
    const oppForBattle = mode === "ghost" ? { ...opponent, maxHp: roundHp } : opponent;
    battleRef.current = createBattle(placed, oppForBattle, { playerMaxHp: roundHp });
    setBattlePaused(false); setBattleSpeed(1); setResultCardVisible(false); setPendingBonusGems([]);
    setPhase("battle");
    setUiTick((t) => t + 1);
  };
  const togglePause = () => {
    const b = battleRef.current; if (!b || b.over) return;
    b.paused = !b.paused; setBattlePaused(b.paused); setUiTick((t) => t + 1);
  };
  const cycleSpeed = () => {
    const b = battleRef.current; if (!b || b.over) return;
    const next = b.speed >= 4 ? 1 : b.speed * 2;
    b.speed = next; setBattleSpeed(next); setUiTick((t) => t + 1);
  };
  const finishBattle = (outcome: string): void => {
    const b = battleRef.current;
    if (!b || b._finished) return;
    b._finished = true;
    if (mode === "live") {
      const session = liveSessionRef.current;
      const st = session?.state;
      if (session && st) {
        const isPvp = liveBattleKindRef.current === "pvp";
        const isHost = st.role === "host";
        const canonicalWin = outcome === "win";
        const localWin = isPvp ? (isHost ? canonicalWin : !canonicalWin) : canonicalWin;
        const localHp = isPvp && !isHost ? b.enemy.hp : b.player.hp;
        const localMax = isPvp && !isHost ? b.enemy.maxHp : b.player.maxHp;
        playSfx("death");
        if (localWin) setTimeout(() => playSfx("win"), 350);
        const msg = session.submitResult(localWin ? "win" : "loss", Math.max(0, localHp) / Math.max(1, localMax));
        if (msg) liveTransportRef.current?.send(msg);
        resultSentAtRef.current = Date.now();
        setMatchUi({ ...session.state });
        setPhase("result");
        syncLiveRef.current(session.state);
      }
      return;
    }
    if (mode === "arena" && arenaSessionRef.current) {
      const session = arenaSessionRef.current;
      const info = arenaBattleInfoRef.current;
      const canonicalWin = outcome === "win";
      let localWin: boolean;
      let localHp: number;
      let localMax: number;
      let winnerRemainingHp: number;
      if (info.kind === "pvp") {
        localWin = info.canonicalIsMe ? canonicalWin : !canonicalWin;
        localHp = info.canonicalIsMe ? b.player.hp : b.enemy.hp;
        localMax = info.canonicalIsMe ? b.player.maxHp : b.enemy.maxHp;
        winnerRemainingHp = canonicalWin ? b.player.hp : b.enemy.hp;
      } else {
        // monster / ghost: local player is battle.player, outcome is direct
        localWin = canonicalWin;
        localHp = b.player.hp;
        localMax = b.player.maxHp;
        winnerRemainingHp = canonicalWin ? 0 : b.enemy.hp;
      }
      playSfx("death");
      if (localWin) setTimeout(() => playSfx("win"), 350);
      const msg = session.submitResult(localWin ? "win" : "loss", Math.max(0, localHp) / Math.max(1, localMax), Math.max(0, winnerRemainingHp));
      if (msg) arenaTransportRef.current?.send(msg);
      arenaResultSentAtRef.current = Date.now();
      if (info.kind === "monster" && localWin) {
        const picks = new Set<string>();
        let guard = 0;
        while (picks.size < 3 && guard++ < 60) picks.add(randomShopDef(round));
        setArenaChest([...picks]);
      }
      setArenaUi({ ...session.state });
      setPhase("result");
      syncArenaRef.current(session.state);
      return;
    }
    playSfx("death");
    if (outcome === "win") setTimeout(() => playSfx("win"), 350);
    if (outcome === "win") {
      setWins((w) => w + 1); setLives((l) => Math.min(RUN_MAX_HP, l + RUN_WIN_HEAL));
    } else {
      setLives(Math.max(0, lives - runLossDamage(round, b.enemy.hp)));
    }
    setPhase("result");
    saveMatchResult({ playerName: ghostName.trim() || "You", opponent, result: outcome, mode });
  };
  const tickBattleOnce = (): void => {
    const b = battleRef.current;
    if (!b) return;
    if (soundBattleRef.current !== b) {
      soundBattleRef.current = b; seenAttacksRef.current.clear();
      playSfx("battleStart");
    }
    const outcome = tickBattle(b);
    // Sounds for attacks created by this tick: swing now, impact on arrival.
    for (const ev of b.attacks) {
      if (seenAttacksRef.current.has(ev.id)) continue;
      seenAttacksRef.current.add(ev.id);
      playAttackSwing(ev);
      if (!ev.miss) setTimeout(() => playAttackImpact(ev), travelMsForSpeed(b.speed));
    }
    setUiTick((t) => t + 1);
    if (outcome) finishBattle(outcome);
  };
  useInterval(phase === "battle", tickBattleOnce, TICK * 1000);
  useMusicBattleDuck(phase === "battle" && !battlePaused);
  // Solo prep countdown (50s): auto-start the battle at zero to keep packing fast.
  // Pauses while an item is in hand or the leave-run confirm dialog is open.
  useInterval(screen === "game" && phase === "shop" && !isLiveMode && !held && !confirmLeaveMenuOpen, () => {
    playCountdownTick(prepSeconds);
    if (prepSeconds <= 1) startBattle();
    else setPrepSeconds((s) => s - 1);
  }, 1000);
  // Live prep countdown: auto-lock when it runs out.
  useInterval(mode === "live" && matchUi?.phase === "prep" && !matchUi.myLocked, () => {
    playCountdownTick(prepSeconds);
    if (prepSeconds <= 1) lockLiveBuild();
    else setPrepSeconds((s) => s - 1);
  }, 1000);
  // Live result timeout: advance without the peer's result after the grace period.
  // Live Arena prep countdown: auto-lock when it runs out.
  useInterval(mode === "arena" && arenaUi?.phase === "prep" && !!arenaUi.localId && arenaUi.players[arenaUi.localId]?.alive === true && arenaUi.players[arenaUi.localId]?.lockedRound !== arenaUi.round, () => {
    playCountdownTick(prepSeconds);
    if (prepSeconds <= 1) lockArenaBuild();
    else setPrepSeconds((s) => s - 1);
  }, 1000);
  // Live Arena result timeout: advance without a missing player's result.
  useInterval(mode === "arena" && arenaUi?.phase === "round-result", () => {
    const s = arenaSessionRef.current;
    if (s && arenaResultSentAtRef.current && Date.now() - arenaResultSentAtRef.current > RESULT_TIMEOUT_MS) {
      s.dispatch({ type: "result-timeout", from: s.state.localId });
      setArenaUi({ ...s.state });
      syncArenaRef.current(s.state);
    }
  }, 1000);
  useInterval(mode === "live" && matchUi?.phase === "round-result", () => {
    const s = liveSessionRef.current;
    if (s && resultSentAtRef.current && Date.now() - resultSentAtRef.current > RESULT_TIMEOUT_MS) {
      s.dispatch({ type: "result-timeout", from: s.state.localId });
      setMatchUi({ ...s.state });
      syncLiveRef.current(s.state);
    }
  }, 1000);

  const handleNextRound = (extraGold = 0): void => {
    if (phase !== "result") return;
    battleRef.current = null;
    setResultCardVisible(false);
    setPendingBonusGems([]);
    setPhase("shop");
    if (lives <= 0) {
      // New run: fresh shop (reserves do not carry into a restart), wiki start gold.
      resetRunState();
      setOpponent(makeMonster(1)); setMode("monster"); setArenaChest(null);
      setNotice("New run started — your starter dagger is in the bag. Good luck!");
      return;
    }
    const next = round + 1;
    // Wiki economy: round-only income (no interest, no win bonus), unspent gold
    // carries over, plus shop-entered effects from PLACED gold items.
    const entered = shopEnteredEffects(placed);
    const bonusGems = pendingBonusGems.length ? pendingBonusGems : entered.gems;
    const bagTiles = bagCellsOf(placed).size;
    setShop(upgradeShopSlots(carryReservedShop(shop, () => drawShopDefForRound(next, bagTiles)), placed));
    setTradeOffer(rollTradeOffer(placed, stash, next));
    setRerollsUsedThisRound(0); setCustomerFreeUsed(false);
    setRound(next);
    setGold(gold + goldForRound(next) + entered.gold + extraGold);
    if (bonusGems.length) setStash((prev) => [...prev, ...bonusGems.map((defId) => ({ uid: uidRef.current++, defId, rot: 0 }))]);
    setPrepSeconds(SOLO_PREP_SECONDS);
    if (mode === "ghost") void loadGhostOpponent(next);
    else setOpponent(makeMonster(next));
  };
  const claimArenaChest = (defId: string | null): void => {
    if (defId) setStash((prev) => [...prev, { uid: uidRef.current++, defId, rot: 0 }]);
    else if (arenaUi) setGold((g) => g + 8); // live arena: round advance is sync-driven, not handleNextRound
    playSfx("buy");
    setArenaChest(null);
    if (!arenaUi) handleNextRound(defId ? 0 : 8);
  };

  // ---------- Live 1v1 (15 synchronized rounds, seeded battles) ----------
  const startLiveBattle = (state: MatchState): void => {
    const round = state.round;
    const kind = roundKind(round) ?? "monster";
    liveBattleKindRef.current = kind;
    if (kind === "pvp") {
      // Canonical orientation (host build as player) so both clients simulate
      // the identical battle from the same builds+seed and agree on the result.
      const hostId = state.role === "host" ? state.localId : state.peerId;
      const guestId = hostId === state.localId ? state.peerId : state.localId;
      const fallback = startingBackpack(0).placed;
      const hostPlaced = (hostId && state.builds[hostId]) || fallback;
      const guestPlaced = (guestId && state.builds[guestId]) || fallback;
      const roundHp = playerMaxHpForRound(round);
      const guestDef = combatantFromPlaced(guestPlaced, {
        name: guestId === state.localId ? (ghostName || "You") : (state.peerName || "Opponent"),
        icon: "GH", maxHp: roundHp,
      });
      setOpponent(guestDef);
      battleRef.current = createBattle(hostPlaced, guestDef, { seed: seedForPvP(state.code, round), playerMaxHp: roundHp });
    } else {
      const opp = monsterForLiveRound(state.code, round, state.localId ?? "") ?? makeMonster(round);
      setOpponent(opp);
      // Fight the locked snapshot (same build the peer would validate), not
      // whatever happens to be placed after locking.
      const myPlaced = (state.localId && state.builds[state.localId]) || placed;
      battleRef.current = createBattle(myPlaced, opp, { seed: seedForMonsterBattle(state.code, round, state.localId ?? ""), playerMaxHp: playerMaxHpForRound(round) });
    }
    setBattlePaused(false); setBattleSpeed(1); setResultCardVisible(false); setPendingBonusGems([]);
    setPhase("battle");
    setUiTick((t) => t + 1);
  };
  const syncLiveState = (state: MatchState): void => {
    const prevPhase = livePhaseRef.current;
    if (state.phase === "battle" && liveBattleRoundRef.current !== state.round) {
      liveBattleRoundRef.current = state.round;
      startLiveBattle(state);
    }
    if (state.phase === "prep") {
      if (state.round < appliedLiveRoundRef.current) {
        // Rematch reset: fresh run economy, round 1 again.
        appliedLiveRoundRef.current = state.round;
        liveBattleRoundRef.current = 0;
        resetRunState();
        setPrepSeconds(livePrepSecondsRef.current);
        battleRef.current = null;
        setPhase("shop");
      } else if (state.round > appliedLiveRoundRef.current) {
        appliedLiveRoundRef.current = state.round;
        const entered = shopEnteredEffects(placed);
        const bagTiles = bagCellsOf(placed).size;
        setShop(upgradeShopSlots(carryReservedShop(shop, () => drawShopDefForRound(state.round, bagTiles)), placed));
        setTradeOffer(rollTradeOffer(placed, stash, state.round));
        setRerollsUsedThisRound(0); setCustomerFreeUsed(false);
        setRound(state.round);
        setGold((g) => g + goldForRound(state.round) + entered.gold);
        if (entered.gems.length) setStash((prev) => [...prev, ...entered.gems.map((defId) => ({ uid: uidRef.current++, defId, rot: 0 }))]);
        setPrepSeconds(livePrepSecondsRef.current);
        battleRef.current = null;
        setPhase("shop");
      }
    }
    if (state.phase === "prep" && prevPhase === "match-end") {
      liveRatingRecordedRef.current = false;
    }
    if (state.phase === "match-end" && prevPhase !== "match-end") {
      // Clear the battle so the battle-overlay early return no longer hides
      // the prep tree (pinned "Match over" button + match-end banner modal).
      battleRef.current = null;
      setPhase("result");
      playSfx(state.winnerId === state.localId ? "win" : "death");
      if (auth.userId && !liveRatingRecordedRef.current) {
        liveRatingRecordedRef.current = true;
        const outcome = state.draw ? "draw" : state.winnerId === state.localId ? "win" : "loss";
        void recordLive1v1Result({
          matchId: state.matchId,
          myId: auth.userId,
          oppId: state.peerId && state.peerId !== state.localId ? state.peerId : null,
          myName: liveDisplayName,
          oppName: state.peerName || "Opponent",
          outcome,
        }).then((p) => { if (p) auth.setProfile(p); });
      }
    }
    livePhaseRef.current = state.phase;
  };
  const syncLiveRef = useRef(syncLiveState);
  syncLiveRef.current = syncLiveState;
  const startLiveRoom = async (codeRaw: string, role: "host" | "guest"): Promise<void> => {
    if (!requireLogin()) return;
    const code = normalizeRoomCode(codeRaw);
    if (!isValidRoomCode(code)) { setNotice("Invalid room code — use 4-6 letters/digits from the shared alphabet."); return; }
    liveTransportRef.current?.close();
    resetRunState();
    battleRef.current = null; setPhase("shop");
    setMode("live"); setArenaChest(null);
    const playerId = auth.userId ?? livePlayerIdRef.current;
    const session = new LiveMatchSession({ code, role, playerId });
    liveSessionRef.current = session;
    appliedLiveRoundRef.current = 1;
    liveBattleRoundRef.current = 0;
    livePhaseRef.current = session.state.phase;
    resultSentAtRef.current = null;
    livePrepSecondsRef.current = role === "host" ? normalizePrepSeconds(livePrepChoice, PREP_SECONDS) : PREP_SECONDS;
    setMatchUi({ ...session.state });
    setPrepSeconds(livePrepSecondsRef.current);
    setOpponent({ ...makeMonster(1), name: "Waiting for opponent…", monogram: "…" } as CombatantDef);
    setScreen("game");
    setLivePanelOpen(false);
    const transport = await createLiveTransport(code, playerId);
    liveTransportRef.current = transport;
    setLiveTransportKind(transport.kind);
    const hello = {
      type: "hello",
      from: playerId,
      name: liveDisplayName,
      prepSeconds: livePrepSecondsRef.current,
      ...(role === "host" ? { matchId: session.state.matchId } : {}),
    };
    liveRatingRecordedRef.current = false;
    transport.onMessage((msg: any) => {
      // Guest adopts the host-synced prep duration from hello messages.
      if (msg?.type === "hello" && session.state.role === "guest" && msg?.prepSeconds != null
        && (session.state.phase === "lobby" || session.state.phase === "prep")) {
        const v = normalizePrepSeconds(msg.prepSeconds, livePrepSecondsRef.current);
        livePrepSecondsRef.current = v;
        setLivePrepChoice(v);
        setPrepSeconds(v);
      }
      if (msg?.type === "hello" && session.state.role === "host") transport.send({ ...hello, prepSeconds: livePrepSecondsRef.current });
      session.dispatch(msg);
      setMatchUi({ ...session.state });
      syncLiveRef.current(session.state);
    });
    transport.onPeerLeave(() => {
      if (session.state.phase !== "match-end") {
        session.dispatch({ type: "leave", from: session.state.peerId });
        setMatchUi({ ...session.state });
        syncLiveRef.current(session.state);
      }
    });
    transport.send(hello);
    playSfx("confirm");
  };
  const leaveLive = (): void => {
    const transport = liveTransportRef.current;
    const session = liveSessionRef.current;
    if (transport && session) transport.send({ type: "leave", from: session.state.localId });
    transport?.close();
    liveTransportRef.current = null;
    liveSessionRef.current = null;
    setMatchUi(null);
    setLivePanelOpen(false);
    battleRef.current = null; setPhase("shop");
    setMode("monster");
    setOpponent(makeMonster(round));
    setNotice("Left the live room.");
  };
  // Host prep-duration changes: update local choice and broadcast in lobby.
  const changeLivePrep = (v: number): void => {
    const val = normalizePrepSeconds(v, livePrepSecondsRef.current);
    setLivePrepChoice(val);
    livePrepSecondsRef.current = val;
    setPrepSeconds(val);
    const s = liveSessionRef.current;
    if (s?.state.role === "host" && s.state.phase === "lobby" && s.state.localId) {
      liveTransportRef.current?.send({ type: "hello", from: s.state.localId, name: liveDisplayName, prepSeconds: val });
    }
  };
  const changeArenaPrep = (v: number): void => {
    const val = normalizePrepSeconds(v, arenaPrepSecondsRef.current);
    setArenaPrepChoice(val);
    arenaPrepSecondsRef.current = val;
    setPrepSeconds(val);
    const s = arenaSessionRef.current;
    if (s && !s.state.started) {
      const hello = s.hello(liveDisplayName);
      if (hello) arenaTransportRef.current?.send({ ...hello, prepSeconds: val });
    }
  };
  const lockLiveBuild = (): void => {
    const session = liveSessionRef.current;
    if (!session || inBattle || held) return;
    const msg = session.lock(placed);
    if (!msg) { setNotice("Place a weapon before locking your build."); playSfx("denied", { volume: 0.3 }); return; }
    liveTransportRef.current?.send(msg);
    setMatchUi({ ...session.state });
    playSfx("confirm", { volume: 0.4 });
    syncLiveState(session.state);
  };

  // ---------- Backpack rendering ----------
  // Placement preview uses the item's footprint MASK cells (L/T aware).
  const preview = new Map();
  // Gem socket target: weapon under the hovered cell with a free socket.
  const socketTarget = held && hover && heldIsGem ? weaponAtCell(hover.x, hover.y) : null;
  const socketOk = socketTarget && canSocketInto(socketTarget) ? socketTarget : null;
  const socketCells = new Set(socketOk ? cellsOf(socketOk).map((c) => c.x + "," + c.y) : []);
  // 2x self-upgrade merge target: identical twin under the hovered cell.
  const mergeTarget = !socketOk && held && hover && heldSelfRecipe ? (twinAtCell(hover.x, hover.y) ?? null) : null;
  const mergeCells = new Set(mergeTarget ? cellsOf(mergeTarget).map((c) => c.x + "," + c.y) : []);
  // Auto-swap target: single non-bag item overlapped when dropping into unlocked slots.
  const swapTarget = !socketOk && !mergeTarget && held && hover && !canPlace(placed, held.defId, held.rot, hover.x, hover.y)
    ? swapTargetAt(hover.x, hover.y)
    : null;
  const swapCells = new Set(swapTarget ? cellsOf(swapTarget).map((c) => c.x + "," + c.y) : []);
  const heldIsBag = held ? isBagDef(defById(held.defId)) : false;
  // Star-pattern & synergy preview: highlights cells and connected items both
  // while dragging/holding an item over the grid AND when hovering a placed item.
  const bagsOnBoard = placedBags(placed);
  const itemsOnBoard = placedItems(placed);
  const bagCells = bagCellsOf(placed);
  const occupied = new Set(itemsOnBoard.flatMap((p) => cellsOf(p).map((c) => c.x + "," + c.y)));
  const starHit = new Set<string>(), starMiss = new Set<string>();
  const synergyLinkedUids = new Set<string>();
  const synergyLinks: Array<{ x1: number; y1: number; x2: number; y2: number; key: string }> = [];
  const itemCenterPct = (item: { defId: string; x: number; y: number; rot: number }): { x: number; y: number } => {
    const cs = cellsOf({ uid: 0, ...item });
    const avgX = cs.reduce((s, c) => s + c.x + 0.5, 0) / Math.max(1, cs.length);
    const avgY = cs.reduce((s, c) => s + c.y + 0.5, 0) / Math.max(1, cs.length);
    return { x: (avgX / COLS) * 100, y: (avgY / ROWS) * 100 };
  };
  const hoveredBoardItem = !held && hoveredBoardUid != null
    ? itemsOnBoard.find((p) => String(p.uid) === hoveredBoardUid) ?? null
    : null;
  const focusItem: PlacedItem | null =
    held && hover && !socketCells.size && !mergeCells.size
      ? { uid: held.uid, defId: held.defId, x: hover.x, y: hover.y, rot: held.rot }
      : hoveredBoardItem;
  if (focusItem) {
    const fdef = defById(focusItem.defId);
    const fCenter = itemCenterPct(focusItem);
    const fCells = new Set(cellsOf(focusItem).map((c) => c.x + "," + c.y));
    // 1. Outgoing synergy: cells/items affected by focusItem's star pattern.
    const seenOut = new Set<string>();
    for (const c of starCellsOf(focusItem)) {
      if (c.x < 0 || c.y < 0 || c.x >= COLS || c.y >= ROWS) continue;
      const occupant = itemsOnBoard.find(
        (p) => String(p.uid) !== String(focusItem.uid) && cellsOf(p).some((o) => o.x === c.x && o.y === c.y),
      );
      if (occupant && matchesAffects(defById(occupant.defId), fdef.affects)) {
        starHit.add(c.x + "," + c.y);
        const oKey = String(occupant.uid);
        synergyLinkedUids.add(oKey);
        if (!seenOut.has(oKey)) {
          seenOut.add(oKey);
          const oCenter = itemCenterPct(occupant);
          synergyLinks.push({ x1: fCenter.x, y1: fCenter.y, x2: oCenter.x, y2: oCenter.y, key: `out-${oKey}` });
        }
      } else {
        starMiss.add(c.x + "," + c.y);
      }
    }
    // 2. Incoming synergy: placed support/modifier items whose star hits focusItem.
    for (const other of itemsOnBoard) {
      if (String(other.uid) === String(focusItem.uid)) continue;
      const odef = defById(other.defId);
      if (!odef.affects?.length || !matchesAffects(fdef, odef.affects)) continue;
      const hitsFocus = starCellsOf(other).some((sc) => fCells.has(sc.x + "," + sc.y));
      if (hitsFocus) {
        const oKey = String(other.uid);
        synergyLinkedUids.add(oKey);
        for (const oc of cellsOf(other)) starHit.add(oc.x + "," + oc.y);
        if (!seenOut.has(oKey)) {
          seenOut.add(oKey);
          const oCenter = itemCenterPct(other);
          synergyLinks.push({ x1: oCenter.x, y1: oCenter.y, x2: fCenter.x, y2: fCenter.y, key: `in-${oKey}` });
        }
      }
    }
  }
  let snapGhostValid = false;
  if (held && hover && !socketOk && !mergeTarget) {
    const hdef = defById(held.defId);
    const ok = isBagDef(hdef)
      ? canPlaceBagWithCarried(placed, held.defId, held.rot, hover.x, hover.y, held.carried || [])
      : canPlace(placed, held.defId, held.rot, hover.x, hover.y);
    snapGhostValid = ok;
    for (const [dx, dy] of maskOf(hdef, held.rot)) {
      const x = hover.x + dx, y = hover.y + dy;
      if (x >= 0 && y >= 0 && x < COLS && y < ROWS) preview.set(x + "," + y, ok);
    }
  }
  // Empty / nearly-empty bag pulse hint on the first unlocked free cell.
  let firstFreeCellKey: string | null = null;
  if (!held && !inBattle && itemsOnBoard.length <= 1) {
    for (let y = 0; y < ROWS && !firstFreeCellKey; y++) {
      for (let x = 0; x < COLS; x++) {
        const k = `${x},${y}`;
        if (bagCells.has(k) && !occupied.has(k)) {
          firstFreeCellKey = k;
          break;
        }
      }
    }
  }
  const currentRoundOdds = shopOddsForRound(round);
  const currentTradeChancePct = Math.round(tradeChanceForPlaced(placed) * 100);
  const ownedDefIds = [
    ...placed.map((p) => p.defId),
    ...placed.flatMap((p) => p.sockets || []),
    ...stash.map((s) => s.defId),
  ];
  const enemyFlashKey = battle && !battle.over && battle.flash?.side === "enemy" && Date.now() - battle.flash.at < 300
    ? battle.flash.key : null;

  const dragDef = dragPos && held ? defById(held.defId) : null;
  const dragDims = dragDef && held ? dimsOf(dragDef, held.rot) : null;

  // Recipe-ready prompt: all pieces PLACED on the board. Dismissing ("Later")
  // suppresses this exact ready-set; the Recipe Book (badged) still merges anytime.
  const readyRecipesNow = phase === "shop" ? readyPlacedRecipes(placed) : [];
  const readyKey = readyRecipesNow.map((r) => `${r.result}:${r.components.join("+")}`).sort().join(",");
  const promptRecipe = readyRecipesNow.length && readyKey !== dismissedReadyKey ? readyRecipesNow[0] : null;
  const readyMergeCount = RECIPES.filter((r) => canMerge(stash, placed, r)).length;

  const confirmAndReturnToMenu = (): void => {
    if (mode === "live") leaveLive();
    else if (mode === "arena") leaveArena();
    battleRef.current = null;
    setResultCardVisible(false);
    setPendingBonusGems([]);
    setArenaChest(null);
    setRecipesOpen(false);
    setGuideOpen(false);
    setConfirmLeaveMenuOpen(false);
    setPhase("shop");
    resetRunState();
    setMode("monster");
    setOpponent(makeMonster(1));
    setNotice("");
    setScreen("menu");
  };

  const guideDrawer = guideOpen ? <GuideModal onClose={() => setGuideOpen(false)} /> : null;
  const leaveMenuModal = confirmLeaveMenuOpen ? (
    <>
      <div
        className="arena-modal-backdrop fixed inset-0 bg-[#0B071A]/82 backdrop-blur-sm z-[94]"
        onClick={() => setConfirmLeaveMenuOpen(false)}
        aria-hidden="true"
      />
      <div className="fixed inset-0 z-[95] flex items-center justify-center pointer-events-none p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-run-title"
          className="arena-modal-panel pointer-events-auto w-full max-w-sm rounded-2xl bg-[#1B1338]/96 backdrop-blur-md border-2 border-[#FF7EB6]/70 shadow-[0_24px_64px_rgba(0,0,0,0.82)] p-5 text-[#FFF1CF]"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#8B7BB8]/35">
            <h3 id="leave-run-title" className="font-black text-lg text-[#FFF1CF]">End current run?</h3>
            <button
              type="button"
              onClick={() => setConfirmLeaveMenuOpen(false)}
              aria-label="Cancel"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#2E2452] border border-[#8B7BB8]/65 text-[#FFF1CF] hover:border-[#FFC94D] cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
          <p className="mt-3 text-sm text-[#D8CFF2] leading-relaxed">
            {isLiveMode
              ? "Returning to the main menu will leave your active live room and clear your backpack."
              : `Returning to the main menu will end your Round ${round} run (${wins} win${wins === 1 ? "" : "s"}) and clear your backpack.`}
          </p>
          <div className="mt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmLeaveMenuOpen(false)}
              className="px-3.5 py-2 rounded-xl bg-[#2E2452] border border-[#8B7BB8]/75 hover:bg-[#3D3170] text-xs sm:text-sm font-bold text-[#FFF1CF] cursor-pointer"
            >
              Keep playing
            </button>
            <button
              type="button"
              onClick={confirmAndReturnToMenu}
              className="px-4 py-2 rounded-xl btn-primary font-black text-xs sm:text-sm cursor-pointer"
            >
              End run &amp; leave
            </button>
          </div>
        </div>
      </div>
    </>
  ) : null;

  const header = (
      <header className="relative z-20 shrink-0 w-full max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 sm:gap-3 px-2.5 sm:px-4 pt-2 sm:pt-3 pb-1.5 sm:pb-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-wrap">
          <span className="flex items-center gap-1 sm:gap-1.5" role="img" aria-label={`${Math.max(0, lives)} of ${RUN_MAX_HP} run health`}>
            <HeartIcon filled={lives > 0} className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="hidden sm:inline-block w-24 h-3 rounded-full bg-black/40 border border-ink overflow-hidden align-middle">
              <span className="block h-full hp-bar" style={{ width: `${Math.max(0, Math.min(100, (lives / RUN_MAX_HP) * 100))}%` }} />
            </span>
            <b className="text-xs sm:text-sm text-cream [text-shadow:0_1px_3px_#17102E]">{Math.max(0, lives)}<span className="opacity-60">/{RUN_MAX_HP}</span></b>
          </span>
          <span className="text-xs sm:text-sm font-bold text-cream [text-shadow:0_1px_3px_#17102E] inline-flex items-center gap-1">
            <span>R{round}</span>
            {!isLiveMode && round > 18 && (
              <span className="px-1.5 py-0.5 rounded bg-aurora/30 border border-aurora text-portal text-[10px] sm:text-[11px] font-black uppercase tracking-wider">Endless</span>
            )}
          </span>
          <span className="text-xs sm:text-sm font-black text-gold inline-flex items-center gap-1 [text-shadow:0_1px_3px_#17102E]">
            <span className="inline-block w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-gold border-2 border-[#8a6d1f]" aria-hidden="true" />{gold}
          </span>
          <span className="hidden sm:inline text-sm text-cream/85 [text-shadow:0_1px_3px_#17102E]">Wins {wins}</span>
          {screen === "game" && phase === "shop" && (
            <span className={`inline-flex items-center gap-1 text-xs sm:text-sm font-black [text-shadow:0_1px_3px_#17102E] ${prepSeconds <= 10 ? "text-danger-soft animate-pulse" : "text-gold"}`} role="timer" aria-label={`Prep time ${prepSeconds} seconds`} title="Prep time remaining">
              <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M9 2h6" /></svg>
              {prepSeconds}s
            </span>
          )}
        </div>
        <div className="hidden md:flex items-center gap-2 min-w-0">
          <span className="text-[11px] uppercase tracking-wider text-muted font-black">Next enemy</span>
          <EnemyAvatar opponent={opponent} size={34} />
          <span className="font-black text-cream truncate [text-shadow:0_2px_0_#241B35]">{opponent.boss ? "BOSS · " : ""}{opponent.name}</span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button type="button" onClick={() => setSettingsOpen(true)} title="Settings (audio + account)" aria-label="Settings" className="text-xs sm:text-sm px-2 sm:px-3 py-1.5 rounded-lg bg-panel-raised border border-plum hover:bg-panel font-bold leading-none">
            <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3" /><path d="M14 2v4M8 10v4M16 18v4" /></svg>
          </button>
          <button type="button" onClick={() => { setLeaderboardOpen(true); void loadLeaderboard(); }} className="hidden md:inline-flex text-sm px-3 py-1.5 rounded-lg bg-panel-raised border border-gold text-gold hover:bg-[#4a3d80] font-bold">Leaderboard</button>
          <button type="button" onClick={() => setAuthOpen(true)} title={auth.userId ? "Your account and rating" : "Login required for ranked live play"} className="hidden md:inline-flex text-sm px-3 py-1.5 rounded-lg bg-panel-raised border border-plum hover:bg-[#4a3d80] font-bold max-w-[180px] truncate">
            {auth.userId ? `${auth.profile?.display_name ?? "Account"} · ${auth.profile?.rating ?? "—"}` : "Login"}
          </button>
          <button type="button" onClick={toggleSound} title={soundMuted ? "Unmute sounds" : "Mute sounds"} aria-label={soundMuted ? "Unmute sounds" : "Mute sounds"} className="text-xs sm:text-sm px-2 sm:px-3 py-1.5 rounded-lg bg-panel-raised border border-plum hover:bg-panel font-bold">{soundMuted ? (<svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="m16 9 6 6M22 9l-6 6"/></svg>) : (<svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.6 5.4a9 9 0 0 1 0 13.2"/></svg>)}</button>
          {screen === "game" && phase === "shop" && (
            <>
              <button type="button" onClick={() => { setRecipesOpen((v) => !v); setGuideOpen(false); }} className="relative text-xs sm:text-sm px-2 sm:px-3 py-1.5 rounded-lg bg-panel-raised border border-gold text-gold hover:bg-[#4a3d80] font-bold">Recipes<span className="hidden sm:inline"> Book</span>{readyMergeCount > 0 && <span className="absolute -top-2 -right-2 min-w-5 h-5 px-1 rounded-full bg-hp text-white text-[11px] font-black flex items-center justify-center" aria-label={`${readyMergeCount} recipe(s) ready to merge`}>{readyMergeCount}</span>}</button>
              <button type="button" onClick={() => { setGuideOpen((v) => !v); setRecipesOpen(false); }} className="hidden sm:inline-flex text-sm px-3 py-1.5 rounded-lg bg-panel-raised border border-plum hover:bg-[#4a3d80] font-bold">Guide</button>
              <button type="button" onClick={() => setConfirmLeaveMenuOpen(true)} className="text-xs sm:text-sm px-2 sm:px-3 py-1.5 rounded-lg bg-panel-raised border border-plum hover:bg-[#4a3d80] font-bold">Menu</button>
            </>
          )}
        </div>
      </header>
  );

  const reducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const enemyDied = !!(battle && battle.over && battle.enemy.hp <= 0);
  useTimeout(
    phase === "result" && !!battle && !resultCardVisible,
    () => {
      setPendingBonusGems(!isLiveMode && lives <= 0 ? [] : shopEnteredEffects(placed).gems);
      setResultCardVisible(true);
    },
    reducedMotion ? 0 : enemyDied ? 760 : 320,
  );

  // ---------- Battle stage helpers (projectile origins/destinations, % of stage) ----------
  const relCenter = (ref: RefObject<HTMLDivElement | null>, fallback: { x: number; y: number }): { x: number; y: number } => {
    if (!ref?.current || !stageRef.current) return fallback;
    const s = stageRef.current.getBoundingClientRect();
    const r = ref.current.getBoundingClientRect();
    return {
      x: ((r.left + r.width / 2 - s.left) / s.width) * 100,
      y: ((r.top + r.height / 2 - s.top) / s.height) * 100,
    };
  };
  const attackSource = (ev: AttackEvent): { x: number; y: number } => {
    const charFallback = ev.side === "player" ? { x: 11, y: 68 } : { x: 89, y: 68 };
    const charRef = ev.side === "player" ? playerCharRef : enemyCharRef;
    const boardRef = ev.side === "player" ? playerBoardRef : enemyBoardRef;
    const arr = ev.side === "player" ? placed : (opponent.placed || []);
    const item = arr.find((i) => String(i.uid) === String(ev.key));
    if (!item || !boardRef.current || !stageRef.current) return relCenter(charRef, charFallback);
    const s = stageRef.current.getBoundingClientRect();
    const br = boardRef.current.getBoundingClientRect();
    const { w, h } = dimsOf(defById(item.defId), item.rot);
    return {
      x: ((br.left - s.left + ((item.x + w / 2) / COLS) * br.width) / s.width) * 100,
      y: ((br.top - s.top + ((item.y + h / 2) / ROWS) * br.height) / s.height) * 100,
    };
  };
  const attackTarget = (ev: AttackEvent): { x: number; y: number } =>
    ev.side === "player"
      ? relCenter(enemyCharRef, { x: 86, y: 68 })
      : relCenter(playerCharRef, { x: 14, y: 68 });
  const recentHurt = (side: SideKey, nowMs: number, impactDelayMs: number) => {
    if (!battle) return null;
    const hits = battle.floaters.filter(
      (f) => f.cls === "dmg" && f.side === side && nowMs - f.createdAt >= impactDelayMs && nowMs - f.createdAt < impactDelayMs + 420,
    );
    return hits.length ? hits[hits.length - 1] : null;
  };

  if ((phase === "battle" || phase === "result") && battle) {
    const now = Date.now();
    const spd = Math.max(1, battleSpeed || 1);
    const impactDelayMs = Math.round(travelMsForSpeed(spd) * 0.72);
    const playerFlashKey = battle.flash?.side === "player" && now - battle.flash.at < 380 ? battle.flash.key : null;
    const enemyFlashKeyStage = battle.flash?.side === "enemy" && now - battle.flash.at < 380 ? battle.flash.key : null;
    const activePlayerKeys = new Set<string>(
      battle.attacks
        .filter((a) => a.side === "player" && now - a.createdAt < Math.max(260, Math.round(440 / spd)))
        .map((a) => String(a.key)),
    );
    const activeEnemyKeys = new Set<string>(
      battle.attacks
        .filter((a) => a.side === "enemy" && now - a.createdAt < Math.max(260, Math.round(440 / spd)))
        .map((a) => String(a.key)),
    );
    // Live PvP is simulated in canonical orientation (host = battle.player,
    // guest = battle.enemy) on BOTH clients, so the stage shows the canonical
    // sides/boards/names; only the reported outcome flips for the guest.
    const isLivePvp = mode === "live" && liveBattleKindRef.current === "pvp";
    const liveLocalWin = battle.result ? (isLivePvp && matchUi?.role === "guest" ? battle.result !== "win" : battle.result === "win") : false;
    const liveHostName = matchUi?.role === "host" ? (ghostName || "You") : (matchUi?.peerName || "Opponent");
    const liveGuestName = matchUi?.role === "guest" ? (ghostName || "You") : (matchUi?.peerName || "Opponent");
    const playerBoardPlaced = isLivePvp && battle.player.placed?.length ? battle.player.placed : placed;
    const enemyBoardPlaced = isLivePvp && battle.enemy.placed?.length ? battle.enemy.placed : opponent.placed;
    const hasEnemyItems = !!(enemyBoardPlaced && enemyBoardPlaced.length > 0);
    // Subtle screen shake on large hits (crit or >= 18% of target max HP / >= 8 dmg).
    const recentLargeHit = !battlePaused && !battle.over
      ? [...battle.floaters].reverse().find((f) => {
        if (f.cls !== "dmg") return false;
        const age = now - f.createdAt;
        if (age < impactDelayMs || age > impactDelayMs + 340) return false;
        const targetMax = f.side === "player" ? battle.player.maxHp : battle.enemy.maxHp;
        const amt = f.amount || Math.abs(parseInt(String(f.text), 10)) || 0;
        return !!f.crit || amt >= Math.max(8, Math.ceil(targetMax * 0.18));
      })
      : null;
    const stageShakeCls = recentLargeHit
      ? (recentLargeHit.id % 2 === 0 ? " stage-shake-a" : " stage-shake-b")
      : "";
    // Presentation-only fighter actions from existing events: hit flash/knockback
    // keyed by the latest landed damage floater, attacker lunge keyed by the latest
    // attack. Remounting on the id restarts the CSS animation per event.
    const lastAttackOf = (side: SideKey) => {
      for (let i = battle.attacks.length - 1; i >= 0; i--) if (battle.attacks[i].side === side) return battle.attacks[i];
      return null;
    };
    const fighterAction = (side: SideKey): { key: string; cls: string } => {
      const hurt = recentHurt(side, now, impactDelayMs);
      if (hurt) return { key: `h${hurt.id}`, cls: side === "player" ? "chara-hurt-p" : "chara-hurt-e" };
      const atk = lastAttackOf(side);
      if (atk && now - atk.createdAt < Math.max(280, Math.round(520 / spd))) return { key: `a${atk.id}`, cls: side === "player" ? "chara-lunge-p" : "chara-lunge-e" };
      return { key: "idle", cls: "" };
    };
    const playerAction = fighterAction("player");
    const enemyAction = fighterAction("enemy");
    const playerIsDead = battle.over && battle.player.hp <= 0;
    const enemyIsDead = battle.over && battle.enemy.hp <= 0;
    // Hero sprites: your selected character fights for you (in canonical
    // guest-PvP orientation the boards swap, so the knight stands in for
    // the host side and your hero appears on the enemy side). Named
    // humanoid opponents get their matching roster sprite; true monsters
    // keep their monster art via EnemyAvatar.
    const battlePlayerChar = isLivePvp && matchUi?.role === "guest" ? CHARACTERS[0] : selectedChar;
    const battleEnemyChar = isLivePvp && matchUi?.role === "guest" ? selectedChar : enemyCharacterForName(opponent.name);
    const animPlayState = battlePaused || battle.over ? "paused" : "running";
    const resultIsWin = mode === "live" ? liveLocalWin : battle.result === "win";
    const resultIsGameOver = !isLiveMode && lives <= 0;
    const resultIsRunVictory = !isLiveMode && resultIsWin && !resultIsGameOver && round === 18;
    const resultLossTip = (() => {
      if (resultIsWin) return null;
      const mySide = isLivePvp && matchUi?.role === "guest" ? battle.enemy : battle.player;
      const oppSide = isLivePvp && matchUi?.role === "guest" ? battle.player : battle.enemy;
      const realWeapons = mySide.weapons.filter((w) => w.id !== null);
      if (realWeapons.length === 0) {
        return "No weapon placed — buy a weapon in Truck-kun's Shop to deal real damage.";
      }
      const stamDemand = realWeapons.reduce((sum, w) => sum + (w.staminaCost || 0) / Math.max(0.25, w.cooldown || 1), 0);
      if (stamDemand > mySide.staminaRegen * 1.45 && mySide.stamina < 1) {
        return "Ran out of Stamina — too many heavy weapons for your regen. Add Stamina bags, Food, or lighter weapons.";
      }
      const myPoison = mySide.debuffs.poison || 0;
      if (myPoison >= 4) {
        return `Overwhelmed by Poison (${myPoison} stacks) — socket an Emerald in armor for Resist, or add Regen.`;
      }
      const myCold = mySide.debuffs.cold || 0;
      if (myCold >= 4) {
        return `Slowed by Cold (${myCold} stacks) — add Heat items or speed bags to keep weapons swinging.`;
      }
      if (oppSide.block >= Math.max(15, Math.round(oppSide.maxHp * 0.18))) {
        return "Stalled by heavy Block — Poison, Mana burst, or higher Crit cuts through shields.";
      }
      if (battle.elapsed >= 17) {
        return `Outlasted in Fatigue (${battle.elapsed.toFixed(0)}s) — add more burst DPS or Block/Regen for the late-fight race.`;
      }
      if (oppSide.hp > 0 && oppSide.hp / Math.max(1, oppSide.maxHp) <= 0.2) {
        return `So close (${Math.ceil(oppSide.hp)} HP left)! Aligning one more star synergy or gem upgrade will flip this.`;
      }
      if ((oppSide.buffs.vampirism || 0) + (oppSide.buffs.regen || 0) >= 3) {
        return "Out-sustained by enemy healing — stack more burst DPS or Poison.";
      }
      return `Out-damaged by ${oppSide.name} — add Shield/Armor for Block or merge stronger weapons.`;
    })();
    const startFreshSoloRun = (): void => {
      battleRef.current = null;
      setResultCardVisible(false);
      setPendingBonusGems([]);
      setPhase("shop");
      resetRunState();
      setArenaChest(null);
      if (mode === "ghost") void loadGhostOpponent(1);
      else setOpponent(makeMonster(1));
      setNotice("New run started — try a fresh build!");
    };
    const nextRoundGold = goldForRound(round + 1);
    const bonusGold = placed.reduce((sum, p) => {
      const d = defById(p.defId);
      let add = d?.economy?.shopEnteredGold || 0;
      if (d?.isBag && d.bagEffect?.shopGoldIfFilled) {
        const bagSet = new Set(cellsOf(p).map((c) => c.x + "," + c.y));
        const hasInside = placedItems(placed).some((it) => cellsOf(it).some((c) => bagSet.has(c.x + "," + c.y)));
        if (hasInside) add += d.bagEffect.shopGoldIfFilled;
      }
      return sum + add;
    }, 0);
    const resultLootDefs: ItemDef[] = [
      ...(arenaChest ? arenaChest.map((id) => defById(id)).filter(Boolean) : []),
      ...pendingBonusGems.map((id) => defById(id)).filter(Boolean),
    ];
    const enemySpriteSize = hasEnemyItems ? 164 : 196;
    const enemyWeapon = opponent.weapons?.[0];
    return (
    <div className="min-h-screen">
      {header}
      <main className="max-w-6xl mx-auto px-3 pb-5">
        <div
          ref={stageRef}
          className={
            "battle-stage h-[clamp(530px,calc(100dvh-145px),660px)]"
            + (battle.elapsed >= 17 ? " night" : "")
            + stageShakeCls
          }
        >
          <div className="sun" />
          {battle.elapsed >= 17 && <div className="night-overlay" />}
          <svg className="hills" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,150 Q180,80 380,140 T760,120 T1000,160 L1000,300 L0,300 Z" fill="#241743" opacity="0.85" />
            <path d="M0,210 Q220,150 460,200 T1000,210 L1000,300 L0,300 Z" fill="#17102E" />
            <path d="M0,210 Q220,150 460,200 T1000,210" fill="none" stroke="#FFF1CF" strokeWidth="2" opacity="0.35" />
            <path d="M60,205 l14,-36 l14,36 Z M86,205 l11,-28 l11,28 Z M880,205 l14,-38 l14,38 Z M908,205 l11,-27 l11,27 Z" fill="#241743" />
          </svg>

          {/* Top-center controls — hidden once the fight ends so it never overlaps the result card */}
          {!battle.over && phase === "battle" && (
            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-40">
              <div className="plate flex items-center gap-3 px-3.5 py-1.5">
                <div className="w-24 sm:w-32 h-2.5 bg-black/35 rounded-full overflow-hidden border border-ink" title="Battle progress">
                  <div className="hp-fill h-full progress-bar" style={{ width: Math.min(100, (battle.elapsed / 90) * 100) + "%" }} />
                </div>
                <button type="button" onClick={togglePause} className="font-black text-base leading-none cursor-pointer" title={battlePaused ? "Resume" : "Pause"}>{battlePaused ? "Play" : "Pause"}</button>
                <span className="font-black text-sm">x{battleSpeed}</span>
                <button type="button" onClick={cycleSpeed} className="font-black text-base leading-none cursor-pointer" title="Battle speed">&raquo;</button>
              </div>
            </div>
          )}

          {/* Player backpack (top-left) */}
          <div ref={playerBoardRef} className="absolute z-10 battle-board-left">
            <MiniBackpack
              placed={playerBoardPlaced}
              flashKey={playerFlashKey}
              activeKeys={activePlayerKeys}
              weapons={battle.player.weapons}
              battleOver={battle.over}
              showLinks
              style={{ width: "100%" }}
            />
          </div>

          {/* Right panel: enemy backpack if it has placed items, otherwise a compact monster intent badge */}
          <div ref={enemyBoardRef} className={"absolute z-10 battle-board-right" + (hasEnemyItems ? "" : " battle-board-intent")}>
            {hasEnemyItems ? (
              <MiniBackpack
                placed={enemyBoardPlaced}
                flashKey={enemyFlashKeyStage}
                activeKeys={activeEnemyKeys}
                weapons={battle.enemy.weapons}
                battleOver={battle.over}
                showLinks
                style={{ width: "100%" }}
              />
            ) : (
              <div className="monster-intent-card rounded-xl border-2 border-plum bg-void/82 px-3.5 py-2.5 shadow-lg">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-sm text-cream truncate">{opponent.name}</span>
                  {opponent.boss && (
                    <span className="px-1.5 py-0.5 rounded bg-danger text-void text-[11px] font-black uppercase tracking-wider shrink-0">Boss</span>
                  )}
                </div>
                {enemyWeapon && (
                  <div className="mt-1 flex items-center justify-between gap-2 text-xs text-lavender">
                    <span className="font-bold text-gold truncate">{enemyWeapon.label}</span>
                    <span className="tabular-nums font-semibold shrink-0">
                      {enemyWeapon.damageMin ?? enemyWeapon.damage}–{enemyWeapon.damageMax ?? enemyWeapon.damage} dmg · {enemyWeapon.cooldown.toFixed(1)}s
                    </span>
                  </div>
                )}
                {enemyWeapon && (
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
                    <span>Acc {enemyWeapon.accuracy ?? 90}%</span>
                    <span>·</span>
                    <span>Stamina {enemyWeapon.staminaCost ?? 1}</span>
                    {(enemyWeapon.poison || 0) > 0 && (
                      <>
                        <span>·</span>
                        <span className="text-poison font-bold">Poison +{enemyWeapon.poison}</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Player fighter + compact stat card directly underneath (bottom-left) */}
          <div className="absolute z-20 flex flex-col items-center gap-1 sm:gap-1.5 battle-fighter-left">
            <div ref={playerCharRef} className="relative flex flex-col items-center justify-end battle-fighter-sprite">
              <span
                className={"block leading-none " + (playerIsDead ? "chara-death" : "chara-bob")}
                style={playerIsDead ? undefined : { animationDuration: `${2.2 / spd}s`, animationPlayState: animPlayState }}
              >
                <span
                  key={playerAction.key}
                  className={`block ${!playerIsDead ? playerAction.cls : ""}`}
                  style={!playerIsDead && playerAction.cls ? { animationDuration: `${0.42 / spd}s`, animationPlayState: animPlayState } : undefined}
                >
                  <CharSprite char={battlePlayerChar} height={172} speed={battleSpeed} paused={battlePaused || battle.over} className="mx-auto drop-shadow-[0_6px_8px_rgba(0,0,0,0.5)]" />
                </span>
              </span>
            </div>
            <div className="w-full">
              <BattleStatPlate
                side={battle.player}
                name={isLivePvp ? liveHostName : `You${ghostName && ghostName !== "You" ? " · " + ghostName : ""}`}
                speed={battleSpeed}
                paused={battlePaused || battle.over}
              />
            </div>
          </div>

          {/* Enemy fighter + compact stat card directly underneath (bottom-right) */}
          <div className="absolute z-20 flex flex-col items-center gap-1 sm:gap-1.5 battle-fighter-right">
            <div ref={enemyCharRef} className="relative flex flex-col items-center justify-end battle-fighter-sprite">
              <span
                className={"block leading-none " + (enemyIsDead ? "chara-death" : "chara-bob")}
                style={enemyIsDead ? undefined : { animationDuration: `${2.2 / spd}s`, animationPlayState: animPlayState }}
              >
                <span
                  key={enemyAction.key}
                  className={`block ${!enemyIsDead ? enemyAction.cls : ""}`}
                  style={!enemyIsDead && enemyAction.cls ? { animationDuration: `${0.42 / spd}s`, animationPlayState: animPlayState } : undefined}
                >
                  {battleEnemyChar
                    ? <CharSprite char={battleEnemyChar} height={enemySpriteSize} speed={battleSpeed} paused={battlePaused || battle.over} flip className="mx-auto drop-shadow-[0_6px_8px_rgba(0,0,0,0.5)]" />
                    : <EnemyAvatar opponent={opponent} size={enemySpriteSize} facePlayer />}
                </span>
              </span>
              {enemyIsDead && (
                <div className="death-particles pointer-events-none" aria-hidden="true">
                  {DEATH_PARTICLES.map((p, idx) => (
                    <span
                      key={idx}
                      className="death-particle"
                      style={
                        {
                          "--dx": `${p.x}px`,
                          "--dy": `${p.y}px`,
                          width: p.s,
                          height: p.s,
                          backgroundColor: p.c,
                          animationDelay: `${p.d}ms`,
                        } as CSSProperties
                      }
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="w-full">
              <BattleStatPlate
                side={battle.enemy}
                name={isLivePvp ? liveGuestName : battle.enemy.name}
                isEnemy
                speed={battleSpeed}
                paused={battlePaused || battle.over}
              />
            </div>
          </div>

          {/* Flying attacks: weapon icon / effect sprite travels item -> opposing character, then impact burst */}
          <AttackEffects
            attacks={battle.attacks}
            now={now}
            speed={battleSpeed}
            paused={battlePaused}
            sourceFor={attackSource}
            targetFor={attackTarget}
            weaponIcon={(ev) => ev.asset ? <img src={ev.asset} alt={ev.label} draggable={false} className="item-img" /> : (isMonogramText(ev.icon) ? <span className="icon-mono">{ev.icon}</span> : ev.icon)}
          />

          {/* Floating damage / heal numbers near characters (damage numbers appear on impact) */}
          {battle.floaters
            .filter((f) => (f.cls === "dmg" ? now - f.createdAt > impactDelayMs && now - f.createdAt < impactDelayMs + 1050 : now - f.createdAt < 1050))
            .map((f) => {
              const sideCls =
                f.cls === "dmg"
                  ? f.side === "player"
                    ? "dmg-player"
                    : "dmg-enemy"
                  : f.cls;
              const critCls = f.crit ? " is-crit" : "";
              // Keep floaters centered neatly over each enlarged fighter
              const mappedLeft = f.side === "player"
                ? 11 + ((f.left - 5) / 18) * 12
                : 75 + ((f.left - 72) / 20) * 12;
              const mappedTop = 44 + ((f.top - 58) / 14) * 14;
              return (
                <span
                  key={f.id}
                  className={`floater ${sideCls}${critCls}`}
                  style={{
                    left: `${mappedLeft}%`,
                    top: `${mappedTop}%`,
                    animationDuration: `${1.05 / spd}s`,
                    animationPlayState: battlePaused ? "paused" : "running",
                  }}
                >
                  {f.crit ? `${f.text}!` : f.text}
                </span>
              );
            })}

          {phase === "result" && (
            <BattleResultCard
              visible={resultCardVisible}
              isWin={resultIsWin}
              isGameOver={resultIsGameOver}
              isRunVictory={resultIsRunVictory}
              isLiveMode={isLiveMode}
              goldReward={nextRoundGold}
              bonusGold={bonusGold}
              runHeal={resultIsWin && !resultIsGameOver && lives < RUN_MAX_HP ? RUN_WIN_HEAL : 0}
              runDamage={!resultIsWin && !resultIsGameOver ? runLossDamage(round, battle.enemy.hp) : 0}
              lossTip={resultLossTip}
              lootDefs={resultLootDefs}
              buttonLabel={isLiveMode ? "Waiting for opponent…" : resultIsGameOver ? "Restart Run" : resultIsRunVictory ? "Continue Endless (R19)" : "Next Round"}
              onAction={() => handleNextRound()}
              secondaryLabel={resultIsRunVictory ? "Start New Run" : undefined}
              onSecondaryAction={resultIsRunVictory ? startFreshSoloRun : undefined}
            />
          )}
          {battlePaused && !battle.over && (
            <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none">
              <span className="plate ribbon font-black text-2xl px-5 py-2 rounded-lg">Paused — press to resume</span>
            </div>
          )}
        </div>

        <div className="plate mt-3 p-3">
          <div className="font-black mb-1">Battle log {battlePaused ? "(paused)" : ""}</div>
          <div className="max-h-28 overflow-y-auto text-sm leading-6">
            {[...battle.logs].reverse().map((l, i) => (
              <div key={i} className={l.cls === "good" ? "text-[#1E7A46] font-semibold" : l.cls === "bad" ? "text-[#C22A44] font-semibold" : ""}>{l.msg}</div>
            ))}
          </div>
        </div>
      </main>
      <footer className="text-center text-muted text-xs pb-6 px-4">Isekai Inventory — Pocket-Sekai Auto Battles. Inspired by Backpack Battles-style auto-battlers. Not affiliated with Playsaurus/PlayWithFurcifer.</footer>
      <Suspense fallback={null}>
        {settingsOpen && (
          <SettingsPanel volumes={soundVolumes} muted={soundMuted} profile={auth.profile} email={auth.email}
            onVolume={changeVolume} onToggleMute={toggleSound}
            onLogin={() => setAuthOpen(true)} onLogout={() => void signOut()}
            onClose={() => setSettingsOpen(false)} />
        )}
        {authOpen && (
          <AuthPanel profile={auth.profile} email={auth.email} reason={authReason}
            onClose={closeAuth}
            onSignedIn={() => { closeAuth(); }} />
        )}
      </Suspense>
    </div>
    );
  }

  if (screen === "menu") {
    const sekaiPower = auth.profile?.rating ?? (1000 + wins * 15);
    const sekaiRank = rankForRating(sekaiPower);
    const sekaiProgressPct = rankProgressPct(sekaiPower);
    return (
      <div className="relative min-h-[100dvh] overflow-x-hidden overflow-y-auto bg-void text-[#F6ECD4] flex flex-col">
        {menuPhoto !== "ok" && <MenuHutBackground />}
        {menuPhoto !== "error" && (
          <img src="/assets/menu-hut.webp" alt="" aria-hidden="true" fetchPriority="high" decoding="async"
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
            style={{ opacity: menuPhoto === "ok" ? 1 : 0 }}
            onLoad={() => setMenuPhoto("ok")} onError={() => setMenuPhoto("error")} />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#110D24]/60 via-transparent to-[#110D24]/50" />
        {/* gentle centre glow behind logo/banners + edge & bottom vignettes */}
        <div className="absolute left-1/2 top-[13%] -translate-x-1/2 w-[min(920px,95vw)] h-[430px] rounded-full bg-gold/10 blur-3xl pointer-events-none z-[4]" aria-hidden="true" />
        <div className="menu-vignette absolute inset-0 pointer-events-none z-[6]" aria-hidden="true" />
        <div className="menu-bottom-vignette absolute inset-x-0 bottom-0 h-[24%] pointer-events-none z-[7]" aria-hidden="true" />
        {/* drifting fireflies/sparkles */}
        <div className="absolute inset-0 z-[5] pointer-events-none overflow-hidden" aria-hidden="true">
          {MENU_FIREFLIES.map((f, i) => (
            <span key={i} className="firefly" style={{ left: f.x + "%", top: f.y + "%", width: f.s, height: f.s, background: f.c, color: f.c, animationDelay: f.d + "s", animationDuration: f.t + "s" }} />
          ))}
        </div>
        {/* subtle twilight frame */}
        <div className="hidden sm:block absolute inset-3 border-[5px] border-[#1A142D]/85 rounded-lg pointer-events-none z-30" />
        <div className="hidden sm:block absolute inset-5 border border-[#E4B95E]/30 rounded-md pointer-events-none z-30" />

        {/* top utility bar: leaderboard + login on left, settings + codex on right */}
        <header className="relative z-40 flex items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-8 pt-3.5 sm:pt-6 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <button type="button" onClick={() => { setLeaderboardOpen(true); void loadLeaderboard(); }}
              className="menu-nav-btn text-xs sm:text-sm shrink-0">
              <svg className="w-3.5 h-3.5 text-[#E4B95E] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a2 2 0 0 0 0 4h3M17 6h3a2 2 0 0 1 0 4h-3" />
              </svg>
              <span className="hidden sm:inline">Leaderboard</span>
              <span className="sm:hidden">Rank</span>
            </button>
            <button type="button" onClick={() => setAuthOpen(true)}
              title={auth.userId ? "Your account and rating" : "Login required for ranked live play"}
              className="menu-nav-btn menu-nav-btn-accent text-xs sm:text-sm max-w-[140px] sm:max-w-[220px] truncate">
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
              </svg>
              <span className="truncate">{auth.userId ? `${auth.profile?.display_name ?? "Account"} · ${auth.profile?.rating ?? "—"}` : "Login"}</span>
            </button>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* settings — ESC also opens this on the main menu */}
            <button type="button" onClick={() => setSettingsOpen(true)} title="Settings" aria-label="Settings"
              className="menu-icon-btn">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3" /><path d="M14 2v4M8 10v4M16 18v4" />
              </svg>
            </button>
            {/* codex / guide: toggles the how-to-play guide */}
            <button type="button" onClick={() => { setGuideOpen((v) => !v); setRecipesOpen(false); }} title="Codex & Guide" aria-label="Codex and How to Play"
              className="menu-icon-btn">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
            </button>
          </div>
        </header>

        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-3.5 sm:px-8 py-2 min-h-0">
          {/* logo block */}
          <div className="relative text-center shrink-0">
            <h1>
              <img src="/assets/logo.webp" alt="Isekai Inventory" fetchPriority="high" decoding="async" className="menu-logo-img mx-auto drop-shadow-[0_12px_28px_rgba(0,0,0,0.65)]" />
            </h1>
          </div>

          {/* hanging pennants on a wooden pole (Start Adventure centered as primary CTA) */}
          <div className="relative mt-4 sm:mt-6 flex flex-wrap md:flex-nowrap items-start justify-center gap-3 sm:gap-4 lg:gap-5">
            <div className="hidden md:block absolute -top-5 -left-6 -right-6 pointer-events-none" aria-hidden="true">
              <div className="menu-rod-bar" />
              <span className="menu-rod-cap absolute -left-2 -top-1" />
              <span className="menu-rod-cap absolute -right-2 -top-1" />
            </div>

            <div className="menu-banner-slot">
              <span className="hidden md:block menu-banner-strap" aria-hidden="true" />
              <span className="hidden md:block menu-banner-ring" aria-hidden="true" />
              <button type="button" onClick={() => { setScreen("game"); loadGhostOpponent(); }} className="menu-banner">
                <span className="banner-inner banner-cloth-crimson">
                  <svg className="banner-icon" viewBox="0 0 24 24" fill="none" stroke="#F6ECD4" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 21V11a7 7 0 0 1 14 0v10l-2.3-2.3-2.4 2.3-2.3-2.3L9.7 21 7.3 18.7 5 21z" fill="#ffffff22" />
                    <circle cx="9.5" cy="11" r="1.1" fill="#F6ECD4" stroke="none" /><circle cx="14.5" cy="11" r="1.1" fill="#F6ECD4" stroke="none" />
                  </svg>
                  <span className="banner-label block font-black">Ghost<br />Arena</span>
                  <span className="banner-sub block">Async PvP</span>
                </span>
              </button>
            </div>

            <div className="menu-banner-slot">
              <span className="hidden md:block menu-banner-strap" aria-hidden="true" />
              <span className="hidden md:block menu-banner-ring" aria-hidden="true" />
              <button type="button" onClick={() => { setBuilderOpen(true); void loadCommunityDecks(); }} className="menu-banner">
                <span className="banner-inner banner-cloth-indigo">
                  <svg className="banner-icon" viewBox="0 0 24 24" fill="none" stroke="#F6ECD4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="7" width="18" height="13" rx="1.5" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18M12 13v4" />
                  </svg>
                  <span className="banner-label block font-black">Deck<br />Builder</span>
                  <span className="banner-sub block">Blueprints & kits</span>
                </span>
              </button>
            </div>

            <div className="menu-banner-slot">
              <span className="hidden md:block menu-banner-strap" aria-hidden="true" />
              <span className="hidden md:block menu-banner-ring menu-banner-ring-primary" aria-hidden="true" />
              <button type="button" onClick={() => { fightMonster(); setScreen("game"); }} className="menu-banner banner-primary">
                <span className="banner-inner banner-cloth-primary">
                  <svg className="banner-icon" viewBox="0 0 24 24" fill="none" stroke="#FFD97D" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 18L17 7M17 7l3-3M13.5 10.5L17 7M6 18l-2.5 2.5" />
                    <path d="M18 18L7 7M7 7L4 4M7 10.5L10.5 7M18 18l2.5 2.5" />
                  </svg>
                  <span className="banner-label block font-black">Start<br />Adventure</span>
                  <span className="banner-sub block">Solo monster run</span>
                </span>
              </button>
            </div>

            <div className="menu-banner-slot">
              <span className="hidden md:block menu-banner-strap" aria-hidden="true" />
              <span className="hidden md:block menu-banner-ring" aria-hidden="true" />
              <button type="button" onClick={() => { if (requireLogin("Log in to join ranked Arena Brawl rooms and track your Elo.")) setArenaPanelOpen(true); }} className="menu-banner">
                <span className="banner-inner banner-cloth-indigo">
                  <svg className="banner-icon" viewBox="0 0 24 24" fill="none" stroke="#F6ECD4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a2 2 0 0 0 0 4h3M17 6h3a2 2 0 0 1 0 4h-3" />
                  </svg>
                  <span className="banner-label block font-black">Arena<br />Brawl</span>
                  <span className="banner-sub block">Last standing</span>
                </span>
              </button>
            </div>

            <div className="menu-banner-slot">
              <span className="hidden md:block menu-banner-strap" aria-hidden="true" />
              <span className="hidden md:block menu-banner-ring" aria-hidden="true" />
              <button type="button" onClick={() => { if (requireLogin("Log in to play ranked Live 1v1 duels and earn Elo rating.")) setLivePanelOpen(true); }} className="menu-banner">
                <span className="banner-inner banner-cloth-crimson">
                  <svg className="banner-icon" viewBox="0 0 24 24" fill="none" stroke="#F6ECD4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                  <span className="banner-label block font-black">Live<br />1v1</span>
                  <span className="banner-sub block">Real-time duel</span>
                </span>
              </button>
            </div>
          </div>
        </main>

        {/* bottom bar in normal flow so Character Stats never covers the banners */}
        <footer className="relative z-20 flex flex-col sm:flex-row items-center sm:items-end justify-between gap-3 px-3.5 sm:px-8 pb-4 sm:pb-6 pt-1 shrink-0">
          {/* player profile glass card, bottom-left (hero portrait integrated inside) */}
          <div className="menu-char-card">
            <div className="menu-char-header">
              <span>Profile</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-sans font-bold tracking-wider" style={{ color: sekaiRank.color }}>
                <RankEmblem tier={sekaiRank} size={15} />
                {sekaiRank.name}
              </span>
            </div>
            <div className="menu-char-body p-2.5 sm:p-3 flex flex-col gap-2">
              <div className="flex items-stretch gap-3">
                {/* framed hero portrait + Change Hero button */}
                <div className="flex flex-col items-center gap-1.5 shrink-0 select-none">
                  <button type="button" onClick={() => setCharSelectOpen(true)}
                    title={`Hero: ${selectedChar.name} — click to change`}
                    aria-label={`Change hero (${selectedChar.name})`}
                    className="menu-char-portrait">
                    <span className="menu-char-shadow" aria-hidden="true" />
                    <CharSprite char={selectedChar} height={74} maxWidth={84} className="relative z-10" />
                  </button>
                  <button type="button" onClick={() => setCharSelectOpen(true)} className="menu-char-change-btn">
                    Change Hero
                  </button>
                </div>

                {/* profile identity rows: Name, Hero, and MMR Rank + emblem */}
                <div className="flex-1 min-w-0 flex flex-col justify-center gap-1.5 text-xs">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#B6ACC9]">Name</span>
                      <input value={ghostName} onChange={(e) => setGhostName(e.target.value)} aria-label="Character name"
                        className="menu-char-name-input text-xs" />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#B6ACC9]">Hero</span>
                      <b className="text-[#FFD97D] truncate">{selectedChar.name}</b>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#B6ACC9]">Rank</span>
                      <span className="inline-flex items-center gap-1.5 font-black truncate" style={{ color: sekaiRank.color }}>
                        <RankEmblem tier={sekaiRank} size={18} />
                        <span>{sekaiRank.name}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sekai Power (MMR rating) progress bar */}
              <div className="border-t border-[#E4B95E]/25 pt-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#B6ACC9] font-semibold">Sekai Power</span>
                  <span className="inline-flex items-baseline gap-1.5">
                    <b style={{ color: sekaiRank.color }}>{sekaiPower}</b>
                    <span className="text-[11px] text-[#B6ACC9]">
                      {sekaiRank.nextRating == null ? "Max Rank" : `/ ${sekaiRank.nextRating}`}
                    </span>
                  </span>
                </div>
                <div className="h-2 mt-1 rounded-full bg-[#090B18]/80 border border-[#E4B95E]/30 overflow-hidden">
                  <div className="hp-fill h-full rounded-full" style={{ width: `${sekaiProgressPct}%`, background: `linear-gradient(90deg, ${sekaiRank.stroke}, ${sekaiRank.color}, ${sekaiRank.accent})` }} />
                </div>
              </div>
            </div>
          </div>

        </footer>

        {builderOpen && (
          <BuildBuilder slots={deckData.slots} equipped={deckData.equipped}
            isSignedIn={Boolean(auth.userId)}
            authorName={liveDisplayName}
            communityDecks={communityDecks}
            communityLoading={communityLoading}
            onRefreshCommunity={() => void loadCommunityDecks()}
            onPostBuild={handlePostCommunityDeck}
            onRequestLogin={supabaseConfigured ? () => { setBuilderOpen(false); openAuth("Log in to save and sync your decks across devices."); } : undefined}
            onSlotChange={updateDeckSlot} onEquip={equipDeck} onClose={() => setBuilderOpen(false)} />
        )}

        {livePanelOpen && (
          <LiveRoomPanel matchUi={matchUi} transportKind={liveTransportKind}
            prepSeconds={livePrepChoice} onPrepSecondsChange={changeLivePrep}
            onCreate={(code) => void startLiveRoom(code, "host")}
            onJoin={(code) => void startLiveRoom(code, "guest")}
            onLeave={leaveLive} onClose={() => setLivePanelOpen(false)} />
        )}

        <Suspense fallback={null}>
          {arenaPanelOpen && (
            <LiveArenaPanel arenaUi={arenaUi} transportKind={arenaTransportKind} playerName={liveDisplayName}
              prepSeconds={arenaPrepChoice} onPrepSecondsChange={changeArenaPrep}
              onCreate={(code, name, prep) => void startArenaRoom(code, "host", name, prep)}
              onJoin={(code, name) => void startArenaRoom(code, "guest", name)}
              onStart={startArenaMatch} onLock={lockArenaBuild}
              onRematch={() => { const s = arenaSessionRef.current; if (!s) return; const m = s.requestRematch(); if (m) arenaTransportRef.current?.send(m); setArenaUi({ ...s.state }); syncArenaRef.current(s.state); }}
              onLeave={leaveArena} onClose={() => setArenaPanelOpen(false)} />
          )}

          {settingsOpen && (
            <SettingsPanel volumes={soundVolumes} muted={soundMuted} profile={auth.profile} email={auth.email}
              onVolume={changeVolume} onToggleMute={toggleSound}
              onLogin={() => setAuthOpen(true)} onLogout={() => void signOut()}
              onClose={() => setSettingsOpen(false)} />
          )}
          {charSelectOpen && (
            <CharacterSelectPanel selectedId={selectedCharId} onSelect={chooseCharacter} onClose={() => setCharSelectOpen(false)} />
          )}
          {authOpen && (
            <AuthPanel profile={auth.profile} email={auth.email} reason={authReason}
              onClose={closeAuth}
              onSignedIn={() => { closeAuth(); }} />
          )}
          {leaderboardOpen && (
            <LeaderboardPanel rows={leaderboardRows} loading={leaderboardLoading} myId={auth.userId}
              myPlace={myLeaderboardPlace > 0 ? myLeaderboardPlace : null} error={leaderboardError}
              onLogin={supabaseConfigured && !auth.userId ? () => { setLeaderboardOpen(false); openAuth("Log in to track your rank & climb the leaderboard."); } : undefined}
              onRefresh={() => void loadLeaderboard()} onClose={() => setLeaderboardOpen(false)} />
          )}
        </Suspense>

        {guideDrawer}
      </div>
    );
  }

  return (
    <div className={(dragPos ? "dragging " : "") + "prep-scene min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden flex flex-col"} onDragStart={(ev) => ev.preventDefault()} onContextMenu={(ev) => { if (held && !inBattle) { ev.preventDefault(); rotateHeld(ev.altKey ? -1 : 1); } }}>
      {header}

      {/* Mobile (<lg) sticky tab bar: switch between Backpack, Shop, Kit & quick Fight without scrolling */}
      <div className="lg:hidden sticky top-0 z-30 px-3 pb-2">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-void/95 border border-plum/80 shadow-lg backdrop-blur-sm">
          <button
            type="button"
            onClick={() => setMobileTab("backpack")}
            className={`flex-1 min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1 ${
              mobileTab === "backpack" ? "bg-gold text-ink shadow" : "text-cream/85 hover:bg-panel/70"
            }`}
          >
            <span>Bag</span>
            {stash.length > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${mobileTab === "backpack" ? "bg-ink text-gold" : "bg-portal/25 text-portal border border-portal/60"}`}>
                +{stash.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("shop")}
            className={`flex-1 min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1 ${
              mobileTab === "shop" ? "bg-gold text-ink shadow" : "text-cream/85 hover:bg-panel/70"
            }`}
          >
            <span>Shop</span>
            <span className={`text-[11px] font-black tabular-nums ${mobileTab === "shop" ? "text-ink/85" : "text-gold"}`}>{gold}g</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("kit")}
            className={`flex-1 min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
              mobileTab === "kit" ? "bg-gold text-ink shadow" : "text-cream/85 hover:bg-panel/70"
            }`}
          >
            Kit
          </button>
          {mode !== "live" && mode !== "arena" && (
            <button
              type="button"
              onClick={startBattle}
              disabled={inBattle || phase === "result" || !!held}
              className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-black bg-sakura text-ink shadow cursor-pointer disabled:opacity-50 shrink-0"
            >
              Fight · {prepSeconds}s
            </button>
          )}
        </div>
      </div>

      <main className="grid grid-cols-1 lg:grid-cols-[310px_minmax(460px,1fr)_320px] xl:grid-cols-[340px_minmax(520px,1fr)_360px] lg:[grid-template-rows:minmax(0,1fr)] gap-4 w-full max-w-[1640px] mx-auto px-3 sm:px-4 pb-20 lg:pb-3 flex-1 min-h-0 lg:overflow-hidden">
        {/* LEFT: shop column (compact 2-column card layout) */}
        <section className={`panel-col min-w-0 min-h-0 flex-col overflow-hidden lg:h-full ${mobileTab === "shop" ? "flex" : "hidden lg:flex"}`}>
          <div className="panel-scroll flex-1 min-h-0 overflow-y-auto pr-1 pt-0.5">
            <div className="shop-head relative z-10 text-center mb-2.5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2 min-w-0 text-left">
                  <img src="/assets/truck-kun.png" alt="Truck-kun, your travelling shopkeeper" draggable={false} className="relative z-10 block h-9 w-auto object-contain shrink-0 [image-rendering:pixelated] drop-shadow-[0_3px_0_rgba(0,0,0,0.35)]" />
                  <div className="min-w-0">
                    <p className="relative z-10 font-black text-sm text-cream leading-tight truncate [text-shadow:0_2px_0_#241B35]">Truck-kun's Shop</p>
                    <p className="text-[11px] text-lavender truncate">Honest goods, fair gold</p>
                  </div>
                </div>
                <div className="purse-badge shrink-0 !py-1 !px-2.5 text-xs" title="Your gold">
                  <GameIcon name="coins" className="w-3.5 h-3.5 text-[#8A6216]" />
                  <span>{gold}g</span>
                </div>
              </div>
              <button onClick={reroll} disabled={inBattle || gold < currentRerollCost || !shopHasRerollableSlot(shop)} title={shopHasRerollableSlot(shop) ? "Replace all non-reserved shop items (sold slots refill too). Reserve items you want to keep. Rerolling cancels any active Trade Offer." : "All shop items are reserved — unreserve one to reroll"} className="w-full px-3 py-1.5 rounded-lg bg-void/85 border border-gold text-gold hover:bg-panel disabled:opacity-70 font-bold text-xs cursor-pointer">Reroll shop ({currentRerollCost}g)</button>
              <div className="mt-1.5 flex flex-wrap justify-center gap-1 text-[11px] font-bold" title="Current round shop rarity odds">
                {RARITY_ORDER.filter((t) => currentRoundOdds[t] > 0).map((t) => (
                  <span key={t} className="px-1.5 py-0.5 rounded bg-void/80 border border-white/15"
                    style={{ color: ({ common: "#D9D2C3", rare: "#57B8FF", epic: "#C4A0FF", legendary: "#FFC94D", godly: "#FF7EB6" })[t] }}>
                    {t[0].toUpperCase()} {currentRoundOdds[t]}%
                  </span>
                ))}
              </div>
              {currentTradeChancePct > 5 && (
                <p className="text-[11px] text-portal mt-1 font-semibold">Trade Offer chance: {currentTradeChancePct}%</p>
              )}
            </div>
            {tradeOffer && (() => {
              const wantDef = defById(tradeOffer.wantDefId);
              const giveDef = defById(tradeOffer.giveDefId);
              const matchesHeld = held?.defId === tradeOffer.wantDefId;
              return (
                <div data-trade-drop="true"
                  onClick={() => { if (held && !inBattle && Date.now() - stashDropAtRef.current > 600) acceptTradeWithHeld(); }}
                  className={`trade-box mb-2.5 ${dragPos && dragOverTrade ? "trade-drop-active" : held && matchesHeld ? "trade-drop-ready cursor-pointer" : ""}`}>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[11px] font-black text-gold uppercase tracking-wide">Trade Offer</span>
                    <span className="text-[11px] text-lavender">Reroll cancels</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1"
                      onMouseEnter={(ev) => showTip(wantDef, ev)} onMouseMove={trackTip} onMouseLeave={() => setHoverDef(null)}>
                      <span className="text-xl shrink-0"><ItemIcon def={wantDef} /></span>
                      <div className="min-w-0">
                        <div className="text-[11px] text-lavender">Give</div>
                        <div className="text-xs font-bold text-cream truncate">{wantDef.name}</div>
                      </div>
                    </div>
                    <span className="text-gold font-black text-sm shrink-0">→</span>
                    <div className="flex items-center gap-1.5 min-w-0 flex-1"
                      onMouseEnter={(ev) => showTip(giveDef, ev)} onMouseMove={trackTip} onMouseLeave={() => setHoverDef(null)}>
                      <span className="text-xl shrink-0"><ItemIcon def={giveDef} /></span>
                      <div className="min-w-0">
                        <div className="text-[11px] text-portal">Get</div>
                        <div className="text-xs font-bold text-cream truncate">{giveDef.name}</div>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-cream/85 mt-1 text-center">
                    {matchesHeld ? "Drop or click here to complete trade!" : `Drag your ${wantDef.name} here to swap`}
                  </p>
                </div>
              );
            })()}
            <div className="shop-list shop-list-compact">
              {shop.map((slot, i) => {
                const def = defById(slot.defId);
                const effPrice = freeFirstBuyAvailable ? 0 : priceForSlot(slot);
                const cantAfford = !slot.sold && gold < effPrice;
                const inEquippedDeck = equippedDeckIds.has(def.id);
                const craftInfo = !slot.sold ? recipePartnerStatus(def.id, ownedDefIds, true) : null;
                return (
                  <div key={i}
                    onMouseEnter={(ev) => showTip(def, ev, slot.sold ? null : effPrice)} onMouseMove={trackTip} onMouseLeave={() => setHoverDef(null)}
                    className={`shop-card shop-card-compact ${slot.sold ? "shop-card-sold" : ""} ${cantAfford ? "cant-afford" : ""} ${slot.reserved && !slot.sold ? "ring-2 ring-gold" : ""} ${inEquippedDeck && !slot.sold ? "shadow-[0_0_0_2px_#FFC94D66]" : ""}`}
                    style={{ borderColor: slot.sold ? "#5B4B8A" : (({ common: "#D9D2C3", rare: "#57B8FF", epic: "#A06BFF", legendary: "#FFC94D", godly: "#FF7EB6" })[def.rarity] || "#8B7BB8") }}>
                    {!slot.sold && (
                      <button type="button" onClick={() => toggleReserve(i)} disabled={inBattle} title={slot.reserved ? "Unreserve this item" : "Reserve: keep this item through rerolls and next round"}
                        className={`absolute top-1 right-1 min-h-[24px] px-2 py-0.5 rounded text-[11px] font-black cursor-pointer disabled:opacity-70 ${slot.reserved ? "bg-gold text-ink" : "bg-void/90 text-gold border border-gold/40 hover:bg-panel"}`}>
                        {slot.reserved ? "Locked" : "Reserve"}
                      </button>
                    )}
                    <div className="shop-card-icon mt-2"><ItemIcon def={def} /></div>
                    <div className="font-bold text-xs leading-tight text-cream mt-1 line-clamp-2">{def.name}</div>
                    <div className="text-lavender text-[11px] leading-tight mt-0.5 line-clamp-2">{def.desc}</div>
                    <div className="flex flex-wrap justify-center gap-1 mt-1">
                      {slot.sale && !slot.sold && <span className="px-1 rounded bg-heal/20 border border-heal/60 text-[#7EE2A8] text-[11px] font-black">SALE</span>}
                      {slot.upgraded && !slot.sold && <span className="px-1 rounded bg-portal/20 border border-portal/60 text-portal text-[11px] font-black">★ UP</span>}
                      {inEquippedDeck && !slot.sold && <span className="px-1 rounded bg-gold text-ink text-[11px] font-black">★ REC</span>}
                      {craftInfo && craftInfo.selfUpgradeReady && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 rounded bg-portal/25 border border-portal text-portal text-[11px] font-black max-w-full truncate">
                          <GameIcon name="anvil" className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">2× → {craftInfo.entries.find((e) => e.isSelfUpgrade)?.resultDef.name ?? "MERGE!"}</span>
                        </span>
                      )}
                      {craftInfo && !craftInfo.selfUpgradeReady && craftInfo.readyCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 rounded bg-portal/25 border border-portal text-portal text-[11px] font-black max-w-full truncate">
                          <GameIcon name="anvil" className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">→ {craftInfo.entries.find((e) => e.readyWithThis)?.resultDef.name ?? "CRAFT!"}</span>
                        </span>
                      )}
                      {craftInfo && craftInfo.readyCount === 0 && craftInfo.hasSelfUpgrade && (
                        <span className="inline-flex items-center gap-0.5 px-1 rounded bg-aurora/25 border border-[#C4A0FF]/70 text-[#E0CCFF] text-[11px] font-bold">
                          <GameIcon name="anvil" className="w-2.5 h-2.5 shrink-0" />2× Merge
                        </span>
                      )}
                      {craftInfo && craftInfo.readyCount === 0 && !craftInfo.hasSelfUpgrade && craftInfo.total > 0 && (
                        <span className="inline-flex items-center gap-0.5 px-1 rounded bg-gold/15 border border-gold/55 text-gold text-[11px] font-bold">
                          <GameIcon name="anvil" className="w-2.5 h-2.5 shrink-0" />Recipe
                        </span>
                      )}
                    </div>
                    <div className="mt-auto pt-1.5 flex items-center justify-between gap-1">
                      {slot.sold
                        ? <span className="price-tag-shop sold !text-[11px] !px-2 !py-0.5">Sold</span>
                        : <button type="button" onClick={() => buy(i)} disabled={inBattle || gold < effPrice} className={`price-tag-shop min-h-[26px] !text-xs !px-2.5 !py-1 ${cantAfford ? "cant-afford" : ""}`} title={cantAfford ? `Not enough gold — costs ${effPrice}g, you have ${gold}g` : `Buy for ${effPrice} gold`}>
                            {slot.sale && effPrice > 0
                              ? <span>{cantAfford ? "✕ " : ""}<s>{def.price}g</s> {effPrice}g</span>
                              : effPrice === 0 ? "Free" : cantAfford ? `✕ ${effPrice}g` : `${effPrice}g`}
                          </button>}
                      <span className="inline-flex items-center gap-1" title={`${def.w}×${def.h} footprint (${maskOf(def, 0).length} slot${maskOf(def, 0).length === 1 ? "" : "s"})`}>
                        <span
                          className="inline-grid gap-[1.5px]"
                          style={{ gridTemplateColumns: `repeat(${dimsOf(def, 0).w}, 5px)` }}
                          aria-hidden="true"
                        >
                          {(() => {
                            const d0 = dimsOf(def, 0);
                            const fSet = new Set(maskOf(def, 0).map(([mx, my]) => `${mx},${my}`));
                            return Array.from({ length: d0.w * d0.h }, (_, pi) => {
                              const px = pi % d0.w, py = Math.floor(pi / d0.w);
                              return <span key={pi} className={fSet.has(`${px},${py}`) ? "w-[5px] h-[5px] rounded-[1px] bg-gold/85" : "w-[5px] h-[5px] rounded-[1px] bg-white/10"} />;
                            });
                          })()}
                        </span>
                        <span className="text-[11px] font-bold text-muted">{def.w}×{def.h}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* MIDDLE: bag (full-width backpack, stash slots + sell zone, build synergies) */}
        <section className={`panel-col min-w-0 min-h-0 flex-col overflow-hidden lg:h-full ${mobileTab === "backpack" ? "flex" : "hidden lg:flex"}`}>
          <div className="panel-scroll flex-1 min-h-0 overflow-y-auto min-w-0 w-full pr-1 pt-0.5">
          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
            <div className="flex items-center gap-2">
              <GameIcon name="knapsack" className="w-5 h-5 text-gold" />
              <h2 className="text-lg font-black text-cream [text-shadow:0_2px_0_#241B35]">Backpack</h2>
              {(() => {
                let freeCount = 0;
                for (const k of bagCells) if (!occupied.has(k)) freeCount++;
                return (
                  <span
                    className={`px-2 py-0.5 rounded-full bg-void/85 border text-[11px] font-bold tabular-nums ${freeCount > 0 ? "border-portal/60 text-portal" : "border-gold/60 text-gold"}`}
                    title={`${freeCount} open slot${freeCount === 1 ? "" : "s"} out of ${bagCells.size} unlocked (${COLS * ROWS} max)`}
                  >
                    {freeCount > 0 ? `${freeCount} free` : "Full"} · {bagCells.size}/{COLS * ROWS}
                  </span>
                );
              })()}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {held && (
                <span className="text-[11px] font-bold text-portal bg-void/85 border border-portal/45 px-2 py-0.5 rounded-md">
                  R rotate · Esc cancel
                </span>
              )}
              <button type="button" onClick={unpackAllToStash} disabled={inBattle || !!held || itemsOnBoard.length === 0}
                title="Move all items from the backpack into your Stash in one click (keeps bags in place)"
                className="px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer bg-void/85 text-[#D8CFF2] border-plum/70 hover:bg-panel hover:text-cream disabled:opacity-45 disabled:cursor-not-allowed">
                Unpack All
              </button>
              <button type="button" onClick={() => setMoveBagsMode((v) => !v)} disabled={inBattle}
                title="Toggle Move Bags mode to grab even completely full bags (moves items inside with the bag)"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${moveBagsMode ? "bg-gold text-ink border-ink" : "bg-void/85 text-cream border-plum hover:bg-panel"}`}>
                <GameIcon name="knapsack" className="w-3.5 h-3.5" />
                {moveBagsMode ? "Moving Bags" : "Move Bags"}
              </button>
            </div>
          </div>

          {/* Bag grid fills the middle panel (~48px-56px responsive cells); top padding leaves room for top-edge bag tabs when moving bags */}
          <div className="pt-2 pb-1">
            <div id="backpack-grid" className={`bp-grid prep-bp-grid mx-auto ${moveBagsMode || heldIsBag ? "show-bag-layer" : ""} ${held ? "has-held touch-none" : ""}`}>
              {Array.from({ length: ROWS * COLS }, (_, i) => {
                const x = i % COLS, y = Math.floor(i / COLS), k = x + "," + y;
                const unlocked = bagCells.has(k);
                const isOccupied = occupied.has(k);
                const isPulseHint = firstFreeCellKey === k;
                // Priority: socket/merge target > swap target > placement footprint > star pattern.
                const cellCls = socketCells.has(k) || mergeCells.has(k) ? " socketing"
                  : swapCells.has(k) ? " swapping"
                  : preview.has(k) ? (preview.get(k) ? " valid" : swapTarget ? " swapping" : " invalid")
                  : starHit.has(k) ? " star-hit"
                  : starMiss.has(k) ? " star-miss" : "";
                return (
                  <div key={k}
                    className={
                      "bp-cell"
                      + (unlocked ? " unlocked" : " locked")
                      + (isOccupied ? " occupied" : "")
                      + (isPulseHint ? " cell-pulse-hint" : "")
                      + cellCls
                    }
                    title={unlocked ? (isOccupied ? undefined : "Open slot — drop or click an item to place here") : "Locked slot — buy bags in the shop to unlock more space"}
                    role="button"
                    tabIndex={!inBattle && (unlocked || !!held) ? 0 : -1}
                    aria-label={`Backpack cell ${x + 1},${y + 1}${!unlocked ? " (locked)" : isOccupied ? " (occupied)" : " (open)"}`}
                    onMouseEnter={() => { if (held && (!hover || hover.x !== x || hover.y !== y)) setHover({ x, y }); }}
                    onFocus={() => { if (held && (!hover || hover.x !== x || hover.y !== y)) setHover({ x, y }); }}
                    onClick={() => tryPlaceAt(x, y)}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        tryPlaceAt(x, y);
                      }
                    }}
                  >
                    {isPulseHint && (
                      <span className="bp-hint-plus" aria-hidden="true">+</span>
                    )}
                  </div>
                );
              })}

              {/* Bag container layer (stitched leather pouch border + top-edge tab so it never overlaps items) */}
              {bagsOnBoard.map((bag) => {
                const def = defById(bag.defId);
                const { w, h } = dimsOf(def, bag.rot);
                const bagHandlers = {
                  role: "button" as const,
                  tabIndex: !inBattle && !held ? 0 : -1,
                  "aria-label": `${def.name} bag — activate to pick up`,
                  onMouseEnter: (ev: ReactMouseEvent) => showTip(def, ev),
                  onMouseMove: trackTip,
                  onMouseLeave: () => setHoverDef(null),
                  onFocus: (ev: React.FocusEvent<HTMLElement>) => {
                    const r = ev.currentTarget.getBoundingClientRect();
                    showTip(def, { clientX: r.right, clientY: r.top });
                  },
                  onBlur: () => setHoverDef(null),
                  onPointerDown: (ev: ReactPointerEvent) => {
                    if (held) return; // let click fall through to grid placement
                    ev.stopPropagation();
                    beginDrag(ev, () => pickUpFromBackpack(bag.uid));
                  },
                  onClick: (ev: ReactMouseEvent) => {
                    if (held) return;
                    ev.stopPropagation();
                    if (ev.detail === 0) pickUpFromBackpack(bag.uid);
                  },
                  onKeyDown: (ev: React.KeyboardEvent) => {
                    if (held || inBattle) return;
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      ev.stopPropagation();
                      pickUpFromBackpack(bag.uid);
                    }
                  },
                };
                const grabCls = `placed-bag rarity-${def.rarity} ${!inBattle && !held ? "clickable touch-none" : ""} ${moveBagsMode && !held ? "bag-grab-top" : ""}`;
                const passthrough: CSSProperties = held ? { pointerEvents: "none" } : {};
                if (def.mask) {
                  const cells = cellsOf(bag);
                  return (
                    <Fragment key={bag.uid}>
                      {cells.map((c, ci) => (
                        <div key={bag.uid + ":" + ci} title={def.desc} className={grabCls}
                          style={{ left: (c.x * 100) / COLS + "%", top: (c.y * 100) / ROWS + "%", width: (100 / COLS) + "%", height: (100 / ROWS) + "%", ...passthrough }}
                          {...bagHandlers}>
                          {ci === 0 && <span className="placed-bag-tab">{def.name}</span>}
                        </div>
                      ))}
                    </Fragment>
                  );
                }
                return (
                  <div key={bag.uid} title={def.desc} className={grabCls}
                    style={{ left: (bag.x * 100) / COLS + "%", top: (bag.y * 100) / ROWS + "%", width: (w * 100) / COLS + "%", height: (h * 100) / ROWS + "%", ...passthrough }}
                    {...bagHandlers}>
                    <span className="placed-bag-tab">{def.name}</span>
                  </div>
                );
              })}

              {/* Placed items layer with rarity-tinted backgrounds/borders + synergy glow */}
              {itemsOnBoard.map((item) => {
                const def = defById(item.defId);
                const { w, h } = dimsOf(def, item.rot);
                const stats = def.type === "weapon" ? weaponStats(placed, item) : null;
                const isFlash = battle && battle.flash?.side === "player" && String(battle.flash.key) === String(item.uid) && Date.now() - battle.flash.at < 300;
                const isSynergyLinked = synergyLinkedUids.has(String(item.uid));
                const isTwinMergeHint = !!heldSelfRecipe && held?.defId === item.defId;
                const isSwapTarget = !!swapTarget && swapTarget.uid === item.uid;
                const isHoveredFocus = !held && hoveredBoardUid === String(item.uid);
                const isDimmedOther = !held && hoveredBoardUid != null && !isHoveredFocus && !isSynergyLinked;
                const craftInfo = recipePartnerStatus(def.id, ownedDefIds, false);
                // On the backpack grid, only show the corner anvil badge when a craft is actually READY right now (reduces clutter).
                const craftDot = craftInfo.readyCount > 0 ? (
                  <span
                    className="craft-dot craft-dot-ready"
                    title="Ready to combine! Open Recipe Book or drop onto twin to merge"
                    aria-hidden="true"
                  >
                    <GameIcon name="anvil" className="w-2.5 h-2.5" />
                  </span>
                ) : null;
                const chips = (item.sockets || []).map((g, gi) => (
                  <button key={gi} title={`${defById(g)?.name} socketed — click ✕ to unsocket to stash`}
                    className="socket-chip"
                    onPointerDown={(ev) => ev.stopPropagation()}
                    onClick={(ev) => { ev.stopPropagation(); unsocketGem(item.uid, gi); }}>
                    {defById(g)?.icon}✕
                  </button>
                ));
                const handlers = {
                  role: "button" as const,
                  tabIndex: !inBattle ? 0 : -1,
                  "aria-label": `${def.name}${item.sockets?.length ? `, ${item.sockets.length} socketed` : ""} — activate to pick up or interact, Backspace to stash`,
                  onMouseEnter: (ev: ReactMouseEvent) => {
                    showTip(def, ev);
                    setHoveredBoardUid(String(item.uid));
                  },
                  onMouseMove: trackTip,
                  onMouseLeave: () => {
                    setHoverDef(null);
                    setHoveredBoardUid((cur) => (cur === String(item.uid) ? null : cur));
                  },
                  onFocus: (ev: React.FocusEvent<HTMLElement>) => {
                    const r = ev.currentTarget.getBoundingClientRect();
                    showTip(def, { clientX: r.right, clientY: r.top });
                    setHoveredBoardUid(String(item.uid));
                  },
                  onBlur: () => {
                    setHoverDef(null);
                    setHoveredBoardUid((cur) => (cur === String(item.uid) ? null : cur));
                  },
                  onContextMenu: (ev: ReactMouseEvent) => {
                    if (!held && !inBattle) {
                      ev.preventDefault();
                      ev.stopPropagation();
                      quickStashItem(item.uid);
                    }
                  },
                  onPointerDown: (ev: ReactPointerEvent) => {
                    if (ev.button !== 0) return;
                    ev.stopPropagation();
                    if (ev.shiftKey && !held && !inBattle) {
                      quickStashItem(item.uid);
                      return;
                    }
                    if (heldIsGem) return; // let the click socket the gem instead
                    setHoveredBoardUid(null);
                    beginDrag(ev, () => pickUpFromBackpack(item.uid));
                  },
                  onClick: (ev: ReactMouseEvent) => {
                    ev.stopPropagation();
                    if (heldIsGem && (def.sockets ?? 0) > 0) { socketHeldInto(item.uid); return; }
                    if (heldSelfRecipe && held?.defId === item.defId) { mergeTwinWithHeld(item); return; }
                    if (ev.detail === 0) pickUpFromBackpack(item.uid);
                  },
                  onKeyDown: (ev: React.KeyboardEvent) => {
                    if (inBattle) return;
                    if ((ev.key === "Backspace" || ev.key === "Delete") && !held) {
                      ev.preventDefault();
                      ev.stopPropagation();
                      quickStashItem(item.uid);
                      return;
                    }
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      ev.stopPropagation();
                      if (heldIsGem && (def.sockets ?? 0) > 0) { socketHeldInto(item.uid); return; }
                      if (heldSelfRecipe && held?.defId === item.defId) { mergeTwinWithHeld(item); return; }
                      if (!held) pickUpFromBackpack(item.uid);
                    }
                  },
                };
                const itemStateCls =
                  `${!inBattle ? "clickable touch-none" : ""}`
                  + `${isFlash ? " attacking" : ""}`
                  + `${isSynergyLinked ? " synergy-linked" : ""}`
                  + `${isTwinMergeHint ? " merge-target-hint" : ""}`
                  + `${isSwapTarget ? " swap-target-hint" : ""}`
                  + `${isHoveredFocus ? " hovered-focus" : ""}`
                  + `${isDimmedOther ? " dimmed-other" : ""}`;
                const body = (withText: boolean) => (<>
                  {(w > 1 || h > 1) && (
                    <span
                      className="item-slot-grid"
                      style={{ "--iw": w, "--ih": h } as CSSProperties}
                      aria-hidden="true"
                    />
                  )}
                  <ItemIcon def={def} />
                  {!held && !isFlash && !isDimmedOther && <WeaponIdle id={def.id} x={item.x} y={item.y} />}
                  {withText && !def.asset && <span className="pname">{def.name}</span>}
                  {withText && !def.asset && <span className="psize">{w}×{h}{stats ? ` · ${stats.damageMin}–${stats.damageMax}` : ""}</span>}
                  {withText && chips.length > 0 && <span className="socket-chips">{chips}</span>}
                  {craftDot}
                </>);
                if (def.mask) {
                  const cells = cellsOf(item);
                  const cellSet = new Set(cells.map((c) => `${c.x},${c.y}`));
                  const minX = Math.min(...cells.map((c) => c.x)), maxX = Math.max(...cells.map((c) => c.x));
                  const minY = Math.min(...cells.map((c) => c.y)), maxY = Math.max(...cells.map((c) => c.y));
                  const bw = maxX - minX + 1, bh = maxY - minY + 1;
                  return (
                    <Fragment key={item.uid}>
                      {cells.map((c, ci) => {
                        const hasN = cellSet.has(`${c.x},${c.y - 1}`);
                        const hasS = cellSet.has(`${c.x},${c.y + 1}`);
                        const hasW = cellSet.has(`${c.x - 1},${c.y}`);
                        const hasE = cellSet.has(`${c.x + 1},${c.y}`);
                        return (
                          <div key={item.uid + ":" + ci} title={`${def.name} (${cells.length} slots) — Right-click to stash`}
                            className={`placed-item prep-placed-item rarity-${def.rarity} ${itemStateCls}`}
                            style={{
                              left: (c.x * 100) / COLS + "%",
                              top: (c.y * 100) / ROWS + "%",
                              width: (100 / COLS) + "%",
                              height: (100 / ROWS) + "%",
                              borderTopWidth: hasN ? 0 : 2,
                              borderBottomWidth: hasS ? 0 : 2,
                              borderLeftWidth: hasW ? 0 : 2,
                              borderRightWidth: hasE ? 0 : 2,
                              borderTopLeftRadius: hasN || hasW ? 0 : 8,
                              borderTopRightRadius: hasN || hasE ? 0 : 8,
                              borderBottomLeftRadius: hasS || hasW ? 0 : 8,
                              borderBottomRightRadius: hasS || hasE ? 0 : 8,
                            }}
                            {...handlers} />
                        );
                      })}
                      <div className={`placed-item-asset ${isDimmedOther ? "dimmed-other" : ""}`}
                        style={{ left: (minX * 100) / COLS + "%", top: (minY * 100) / ROWS + "%", width: (bw * 100) / COLS + "%", height: (bh * 100) / ROWS + "%", ...footprintMaskStyle(cells, minX, minY, bw, bh) }}>
                        <ItemIcon def={def} />
                        {chips.length > 0 && <span className="socket-chips">{chips}</span>}
                        {craftDot}
                      </div>
                    </Fragment>
                  );
                }
                return (
                  <div key={item.uid} title={`${def.name} (${w}×${h}) — Right-click to stash`}
                    className={`placed-item prep-placed-item rarity-${def.rarity} ${itemStateCls}`}
                    style={{ left: (item.x * 100) / COLS + "%", top: (item.y * 100) / ROWS + "%", width: (w * 100) / COLS + "%", height: (h * 100) / ROWS + "%" }}
                    {...handlers}>
                    {body(true)}
                  </div>
                );
              })}

              {/* Grid-snapped drag ghost preview (green = valid, amber = swap 1, red = invalid) */}
              {held && hover && !socketOk && !mergeTarget && (() => {
                const hdef = defById(held.defId);
                const hdims = dimsOf(hdef, held.rot);
                const ghostCls = `snap-ghost ${snapGhostValid ? "snap-ghost-valid" : swapTarget ? "snap-ghost-swap" : "snap-ghost-invalid"}`;
                if (hdef.mask) {
                  const cells = maskOf(hdef, held.rot).map(([dx, dy]) => ({ x: hover.x + dx, y: hover.y + dy }));
                  const minX = Math.min(...cells.map((c) => c.x)), maxX = Math.max(...cells.map((c) => c.x));
                  const minY = Math.min(...cells.map((c) => c.y)), maxY = Math.max(...cells.map((c) => c.y));
                  const bw = maxX - minX + 1, bh = maxY - minY + 1;
                  return (
                    <div className={ghostCls}
                      style={{ left: (minX * 100) / COLS + "%", top: (minY * 100) / ROWS + "%", width: (bw * 100) / COLS + "%", height: (bh * 100) / ROWS + "%", ...footprintMaskStyle(cells, minX, minY, bw, bh) }}
                      aria-hidden="true">
                      <ItemIcon def={hdef} />
                    </div>
                  );
                }
                return (
                  <div className={ghostCls}
                    style={{ left: (hover.x * 100) / COLS + "%", top: (hover.y * 100) / ROWS + "%", width: (hdims.w * 100) / COLS + "%", height: (hdims.h * 100) / ROWS + "%" }}
                    aria-hidden="true">
                    <ItemIcon def={hdef} />
                  </div>
                );
              })()}

              {/* Subtle SVG synergy connection lines between focused item and affected neighbors */}
              {synergyLinks.length > 0 && (
                <svg className="synergy-lines-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  {synergyLinks.map((ln) => (
                    <g key={ln.key}>
                      <line x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2} className="synergy-line" vectorEffect="non-scaling-stroke" />
                      <circle cx={ln.x2} cy={ln.y2} r="1.4" fill="#4DE8D8" />
                    </g>
                  ))}
                </svg>
              )}
            </div>

            {/* Empty / nearly-empty bag hint */}
            {firstFreeCellKey && (
              <p className="text-center text-xs text-portal mt-1.5 font-semibold">
                {stash.length > 0
                  ? "Drag an item from your Stash into the glowing slot — press R to rotate."
                  : "Buy gear from Truck-kun's Shop and drop it into the glowing slot."}
              </p>
            )}
          </div>

          {held && (
            <div className="mt-2 p-2.5 bg-panel-raised border border-dashed border-gold rounded-xl flex gap-2 items-center flex-wrap text-xs">
              <span>
                Holding: <b>{defById(held.defId).name}</b>
                {held.carried?.length ? ` (+${held.carried.length} inside)` : ""}
                {!defById(held.defId).unsellable ? ` (sell ${sellPriceOf(defById(held.defId))}g)` : " (starter bag)"}
                {mergeTarget && heldSelfRecipe ? (
                  <span className="ml-1.5 text-portal font-black">→ Drop to merge into {defById(heldSelfRecipe.result).name}!</span>
                ) : swapTarget ? (
                  <span className="ml-1.5 text-gold font-black">→ Drop to swap with {defById(swapTarget.defId).name}</span>
                ) : heldSelfRecipe && itemsOnBoard.some((p) => p.defId === held.defId) ? (
                  <span className="ml-1.5 text-portal font-bold">· Drop onto glowing twin to merge!</span>
                ) : null}
              </span>
              <button onClick={() => rotateHeld(-1)} disabled={inBattle} title="Rotate counter-clockwise (Shift+R / Q / Alt+right-click)" className="px-2.5 py-1 rounded-lg bg-panel hover:bg-aurora disabled:opacity-70 font-semibold cursor-pointer">↺</button>
              <button onClick={() => rotateHeld(1)} disabled={inBattle} title="Rotate clockwise (R / right-click)" className="px-2.5 py-1 rounded-lg bg-panel hover:bg-aurora disabled:opacity-70 font-semibold cursor-pointer">Rotate ↻</button>
              <button onClick={sellHeld} disabled={inBattle || !!defById(held.defId).unsellable} className="px-2.5 py-1 rounded-lg bg-panel hover:bg-aurora disabled:opacity-70 font-semibold cursor-pointer">Sell</button>
              <button onClick={cancelHeld} disabled={inBattle} className="px-2.5 py-1 rounded-lg bg-panel hover:bg-aurora disabled:opacity-70 font-semibold cursor-pointer">Put back</button>
            </div>
          )}

          {/* Floating cursor ghost while dragging OUTSIDE the backpack grid (over stash/sell/trade) */}
          {dragPos && held && dragDef && dragDims && !hover && (
            <div className="fixed z-[100] pointer-events-none select-none" style={{ left: dragPos.x, top: dragPos.y, transform: "translate(-50%,-55%) rotate(-3deg)" }}>
              {dragDef.mask ? (
                <div className="relative" style={{ width: dragDims.w * 36, height: dragDims.h * 36, opacity: 0.92 }}>
                  {maskOf(dragDef, held.rot).map(([dx, dy], i) => (
                    <div key={i} className={`placed-item prep-placed-item rarity-${dragDef.rarity}`}
                      style={{ left: dx * 36, top: dy * 36, width: 36, height: 36 }}>
                      {i === 0 && <ItemIcon def={dragDef} />}
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`placed-item prep-placed-item rarity-${dragDef.rarity}`}
                  style={{ position: "relative", width: Math.max(58, dragDims.w * 36), height: Math.max(58, dragDims.h * 36), opacity: 0.92 }}>
                  <ItemIcon def={dragDef} />
                  <span className="pname">{dragDef.name}</span>
                  <span className="psize">{dragDims.w}×{dragDims.h}</span>
                </div>
              )}
            </div>
          )}

          {/* Stash slot row + dedicated Sell drop zone */}
          <div className="mt-2.5 flex items-stretch gap-2.5">
            <div data-stash-drop="true"
              onClick={() => { if (held?.source === "backpack" && !inBattle && Date.now() - stashDropAtRef.current > 600) returnHeldToStash(); }}
              className={`stash-tray flex-1 min-w-0 rounded-xl p-2 transition ${dragPos && dragOverStash ? "stash-drop-active" : held && dragPos ? "stash-drop-ready" : ""}`}>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <h3 className="font-bold text-xs uppercase tracking-wider text-cream/90">Stash (owned, not placed)</h3>
                <span className="text-[11px] text-lavender">{stash.length} item{stash.length === 1 ? "" : "s"}</span>
              </div>
              <div className="stash-slots-row">
                {stash.map((it) => {
                  const def = defById(it.defId);
                  const craftInfo = recipePartnerStatus(def.id, ownedDefIds, false);
                  return (
                    <button key={it.uid}
                      onPointerDown={(ev) => beginDrag(ev, () => pickUpFromStash(it.uid))}
                      onClick={(ev) => { if (ev.detail === 0) pickUpFromStash(it.uid); }}
                      onMouseEnter={(ev) => showTip(def, ev)} onMouseMove={trackTip} onMouseLeave={() => setHoverDef(null)}
                      className={`relative stash-slot stash-slot-filled rarity-${def.rarity} touch-none select-none cursor-grab active:cursor-grabbing`}
                      title={`${def.name} (${def.w}×${def.h}) — drag into backpack`}>
                      <div className="stash-slot-icon"><ItemIcon def={def} /></div>
                      <span className="stash-slot-name">{def.name}</span>
                      {(it.sockets || []).length > 0 && (
                        <span className="text-[11px] font-black text-portal leading-none">{(it.sockets || []).length} gem</span>
                      )}
                      {craftInfo.readyCount > 0 && (
                        <span
                          className="craft-dot craft-dot-ready"
                          title="Ready to combine!"
                          aria-hidden="true"
                        >
                          <GameIcon name="anvil" className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
                {Array.from({ length: Math.max(0, 6 - stash.length) }, (_, idx) => (
                  <div key={`empty-${idx}`} className="stash-slot stash-slot-empty" aria-hidden="true">
                    <span className="text-sm font-bold text-plum/35">+</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Sell drop zone: shows gold value on hover/drag */}
            {(() => {
              const heldDefObj = held ? defById(held.defId) : null;
              const heldSellable = !!heldDefObj && !heldDefObj.unsellable;
              const heldSellGold = heldSellable && heldDefObj ? sellPriceOf(heldDefObj) : 0;
              return (
                <div
                  data-sell-drop="true"
                  onClick={() => { if (held && heldSellable && !inBattle && Date.now() - stashDropAtRef.current > 600) sellHeld(); }}
                  className={`sell-drop-zone w-[78px] sm:w-[104px] shrink-0 rounded-xl p-2 flex flex-col items-center justify-center text-center gap-1 transition ${
                    dragOverSell && heldSellable
                      ? "sell-drop-active"
                      : held && heldSellable
                        ? "sell-drop-ready cursor-pointer"
                        : "sell-drop-idle"
                  }`}
                  title={heldSellable ? `Drop or click here to sell for +${heldSellGold} gold` : "Drag an item here to sell it for gold"}
                >
                  <GameIcon name="coins" className={`w-6 h-6 ${heldSellable ? "text-gold" : "text-muted"}`} />
                  {held ? (
                    heldSellable ? (
                      <>
                        <span className="text-[11px] font-black text-gold leading-tight">+{heldSellGold}g</span>
                        <span className="text-[11px] font-bold text-cream/90 leading-none">Drop to sell</span>
                      </>
                    ) : (
                      <span className="text-[11px] font-bold text-danger-soft leading-tight">Cannot sell</span>
                    )
                  ) : (
                    <>
                      <span className="text-[11px] font-bold text-cream/85 leading-tight">Sell</span>
                      <span className="text-[11px] text-muted leading-tight">Drop item</span>
                    </>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Build synergies chips + compact DPS / Block summary */}
          <PrepBuildSummary placed={placed} />
          </div>
        </section>

        {/* floating item tooltip (anchors next to the hovered item, flips/clamps
            inside the viewport, and never covers the battle button) */}
        {hoverDef && !held && !dragPos && (() => {
          const btn = typeof document !== "undefined" ? document.getElementById("battle-start-btn") : null;
          const br = btn ? btn.getBoundingClientRect() : null;
          const fpCells = maskOf(hoverDef, 0);
          const fpDims = dimsOf(hoverDef, 0);
          const tipCraft = recipePartnerStatus(hoverDef.id, ownedDefIds, hoverBuyPrice != null);
          const estH = Math.min(
            (typeof window !== "undefined" ? window.innerHeight : 768) - 16,
            195 + fpDims.h * 16 + (hoverDef.type === "weapon" ? 24 : 0)
              + (tipCraft.entries.length > 0 ? 36 + Math.min(4, tipCraft.entries.length) * 78 : 0),
          );
          const pos = clampTooltipPos(tipPos.x, tipPos.y, {
            h: estH,
            avoidRect: br ? { left: br.left, top: br.top, right: br.right, bottom: br.bottom } : null,
          });
          return (
          <div className="item-tooltip" aria-hidden="true" style={{ left: pos.left, top: pos.top }}>
            <div className="flex items-center gap-2">
              <span className="text-2xl shrink-0"><ItemIcon def={hoverDef} /></span>
              <div className="min-w-0">
                <p className="font-black leading-tight text-cream">{hoverDef.name}</p>
                <p className="text-[11px] text-[#D8CFF2]">{metaLine(hoverDef)} · {hoverDef.w}×{hoverDef.h} · {hoverDef.rarity}</p>
              </div>
            </div>
            {(() => {
              const filled = new Set(fpCells.map(([x, y]) => x + "," + y));
              return (
                <div className="mt-1.5" aria-hidden="true">
                  <div style={{ display: "grid", gridTemplateColumns: `repeat(${fpDims.w},14px)`, gap: 2 }}>
                    {Array.from({ length: fpDims.w * fpDims.h }, (_, i) => {
                      const fx = i % fpDims.w, fy = Math.floor(i / fpDims.w);
                      return <span key={i} style={{ width: 14, height: 14, borderRadius: 3 }} className={filled.has(fx + "," + fy) ? "bg-gold border border-ink" : "bg-white/10 border border-white/25"} />;
                    })}
                  </div>
                  <p className="text-[11px] text-[#D8CFF2] mt-1">{fpDims.w}×{fpDims.h}{hoverDef.mask ? ` footprint (${fpCells.length} cells)` : ""}</p>
                </div>
              );
            })()}
            <p className="text-sm mt-1.5 leading-snug">{hoverDef.desc}</p>
            {hoverDef.type !== "weapon" && (hoverDef.sockets ?? 0) > 0 && (
              <p className="text-[11px] text-[#57B8FF] font-semibold mt-1">Gem sockets: {hoverDef.sockets} (armor/defence slot effects)</p>
            )}
            {hoverDef.type === "weapon" && <p className="text-gold text-xs font-semibold mt-1">{weaponStatLine(hoverStats ?? hoverDef)}</p>}
            {!hoverNoPrices && <p className="text-xs text-[#D8CFF2] mt-1">Buy {hoverBuyPrice ?? hoverDef.price}g · Sell {sellPriceOf(hoverDef)}g{hoverDef.sockets ? ` · ${hoverDef.sockets} socket(s)` : ""}</p>}
            {(() => {
              if (!tipCraft.entries.length) return null;
              const rarityColors: Record<string, string> = {
                common: "#D9D2C3", rare: "#57B8FF", epic: "#C4A0FF", legendary: "#FFC94D", godly: "#FF7EB6",
              };
              return (
                <div className="mt-2 pt-1.5 border-t border-plum/45 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-black uppercase tracking-wider text-portal">
                    <span className="inline-flex items-center gap-1">
                      <GameIcon name="anvil" className="w-3 h-3" />
                      Can Craft ({tipCraft.total})
                    </span>
                    {tipCraft.readyCount > 0 && <span className="text-heal">Ready!</span>}
                  </div>
                  {tipCraft.entries.slice(0, 4).map((entry) => {
                    const rKey = `${entry.recipe.result}:${entry.recipe.components.join("+")}`;
                    const rColor = rarityColors[entry.resultDef.rarity] || "#FFF1CF";
                    return (
                      <div key={rKey} className={`rounded-md px-2 py-1.5 border ${entry.readyWithThis ? "bg-heal/10 border-heal/50" : "bg-black/25 border-plum/35"}`}>
                        <div className="flex items-center gap-1.5 text-[11px] leading-tight">
                          <span className="w-5 h-5 shrink-0 inline-flex items-center justify-center"><ItemIcon def={entry.resultDef} /></span>
                          <span className="font-black truncate" style={{ color: rColor }}>{entry.resultDef.name}</span>
                          <span className="text-[11px] capitalize text-muted ml-auto shrink-0">{entry.resultDef.rarity}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] leading-tight flex-wrap mt-0.5">
                          {entry.isSelfUpgrade ? (
                            <>
                              <span className={entry.readyWithThis ? "text-heal font-black" : "text-[#E0CCFF] font-bold"}>
                                {entry.readyWithThis ? "✓ " : ""}2× {hoverDef.name}
                              </span>
                              <span className="text-[11px] text-muted">
                                ({Math.min(entry.neededCopies, entry.ownedCopies + (hoverBuyPrice != null ? 1 : 0))}/{entry.neededCopies})
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="text-lavender">Needs:</span>
                              {entry.partners.map((p, pi) => (
                                <span key={`${p.def.id}-${pi}`} className={p.owned ? "text-heal font-bold" : "text-[#D8CFF2]"}>
                                  {p.owned ? "✓" : "·"} {p.def.name}{pi < entry.partners.length - 1 ? "," : ""}
                                </span>
                              ))}
                            </>
                          )}
                        </div>
                        <p className="text-[11px] text-cream/85 leading-snug mt-0.5 line-clamp-2">{entry.resultDef.desc}</p>
                      </div>
                    );
                  })}
                  {tipCraft.entries.length > 4 && (
                    <div className="text-[11px] text-muted">+{tipCraft.entries.length - 4} more in Recipe Book</div>
                  )}
                </div>
              );
            })()}
          </div>
          );
        })()}

        {/* RIGHT: traveller's kit (Hero card, richer Next Opponent card, Ghost share, pinned Start Battle) */}
        <section className={`panel-col min-w-0 min-h-0 flex-col overflow-hidden lg:h-full ${mobileTab === "kit" ? "flex" : "hidden lg:flex"}`}>
          <div className="shrink-0 flex items-center justify-between gap-2 mb-2">
            <h2 className="text-lg font-black text-cream drop-shadow-[0_2px_0_#241B35]">Traveller's Kit</h2>
            <span className="text-[11px] font-bold text-lavender">Round {round}</span>
          </div>

          {/* Recipe Book lives in the top-right drawer (see below), hidden by default */}

          <div className="panel-scroll flex-1 min-h-0 overflow-y-auto pr-1 pt-0.5 space-y-2.5">
            {/* Hero portrait + stats card (moved from middle panel) */}
            <div className="rounded-xl border border-plum/70 bg-panel/90 p-2.5 flex items-center gap-3">
              <div title={`Hero: ${selectedChar.name}`} className="w-[70px] h-[70px] rounded-lg bg-void/85 border border-gold/45 flex items-end justify-center pb-1 shrink-0 overflow-hidden select-none">
                <CharSprite char={selectedChar} height={64} maxWidth={68} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <p className="font-black text-sm text-cream truncate">{ghostName || "Wanderer"}</p>
                  <span className="px-1.5 py-0.5 rounded bg-void/85 border border-heal/50 text-heal text-[11px] font-bold shrink-0">Wanderer</span>
                </div>
                <p className="text-[11px] text-gold font-semibold truncate">{selectedChar.name}</p>
                <div className="grid grid-cols-3 gap-1.5 mt-1.5 text-center">
                  <div className="rounded-md bg-void/80 border border-plum/35 py-1">
                    <div className="text-xs font-black text-sakura leading-none">{playerMaxHpForRound(round)}</div>
                    <div className="text-[11px] uppercase tracking-wider text-lavender mt-0.5">HP</div>
                  </div>
                  <div className="rounded-md bg-void/80 border border-plum/35 py-1">
                    <div className="text-xs font-black text-portal leading-none">5</div>
                    <div className="text-[11px] uppercase tracking-wider text-lavender mt-0.5">Stam</div>
                  </div>
                  <div className="rounded-md bg-void/80 border border-plum/35 py-1">
                    <div className="text-xs font-black text-gold leading-none">{wins}</div>
                    <div className="text-[11px] uppercase tracking-wider text-lavender mt-0.5">Wins</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Enriched Next Opponent card */}
            <div className="rounded-xl border border-plum/70 bg-panel-raised/90 p-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="font-bold text-sm text-cream">Next Opponent</h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-void/85 border border-gold/55 text-gold text-[11px] font-black" title="Gold earned next round">
                  <GameIcon name="coins" className="w-3 h-3" />
                  +{goldForRound(round + 1)}g
                </span>
              </div>
              <div className="flex items-center gap-3 rounded-lg bg-void/75 border border-plum/45 p-2.5">
                <div className="shrink-0">
                  <EnemyAvatar opponent={opponent} size={56} />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <b className="text-sm text-cream truncate">{opponent.name}</b>
                    {opponent.boss && (
                      <span className="px-1.5 py-0.5 rounded bg-danger text-void text-[11px] font-black uppercase">Boss</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold flex-wrap">
                    <span className="text-sakura">{opponent.maxHp} HP</span>
                    {opponent.kind === "ghost" && (
                      <span className="text-gold">★ {opponent.rating} · R{opponent.round}</span>
                    )}
                  </div>
                  {opponent.weapons && opponent.weapons.length > 0 && (
                    <div className="text-[11px] text-lavender space-y-0.5">
                      {opponent.weapons.slice(0, 2).map((w, wi) => (
                        <div key={wi} className="flex items-center gap-1.5 flex-wrap">
                          <GameIcon name="swords" className="w-3 h-3 text-gold shrink-0" />
                          <span className="font-bold text-cream">{w.label}</span>
                          <span className="text-gold font-semibold">
                            {w.damageMin ?? w.damage}–{w.damageMax ?? w.damage} · {w.cooldown.toFixed(1)}s
                          </span>
                          {(w.poison || 0) > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-poison font-bold">
                              <GameIcon name="poison" className="w-3 h-3" />+{w.poison}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {opponent.trait && (
                    <div className="text-[11px] font-bold text-portal leading-snug pt-0.5">
                      {opponent.trait}
                    </div>
                  )}
                </div>
              </div>
              {mode === "live" && matchUi && (
                <div className="text-xs text-lavender mt-2 space-y-0.5">
                  <p>Live round {matchUi.round}/15 · {roundKind(matchUi.round) === "pvp" ? "PvP vs opponent build" : roundKind(matchUi.round) === "boss" ? "Boss race" : "Monster round"} · room <b className="tracking-widest text-gold">{matchUi.code}</b> ({liveTransportKind === "supabase" ? "online" : "local tabs"})</p>
                  <p>
                    You: {matchUi.localId ? (matchUi.players[matchUi.localId]?.score ?? 0) : 0} pts · {matchUi.localId ? (matchUi.players[matchUi.localId]?.lives ?? 0) : 0} lives {matchUi.myLocked ? "· Locked ✓" : ""}
                    {" | "}{matchUi.peerName || "Opponent"}: {matchUi.peerId ? (matchUi.players[matchUi.peerId]?.score ?? 0) : 0} pts · {matchUi.peerId ? (matchUi.players[matchUi.peerId]?.lives ?? 0) : 0} lives {matchUi.peerLocked ? "· Locked ✓" : ""}
                  </p>
                  <div className="flex gap-2 pt-1">
                    <button type="button" onClick={() => setLivePanelOpen(true)} className="px-2.5 py-1 rounded-lg bg-panel border border-plum hover:bg-aurora text-xs font-bold text-cream">Room</button>
                    <button type="button" onClick={leaveLive} className="px-2.5 py-1 rounded-lg bg-panel border border-plum hover:bg-aurora text-xs font-bold text-cream">Leave match</button>
                  </div>
                </div>
              )}
              {mode === "arena" && arenaUi && (
                <div className="text-xs text-lavender mt-2 space-y-0.5">
                  <p>Live Arena round {arenaUi.round} · {arenaUi.round % 5 === 0 ? "PvP round" : "Monster round"} · {arenaTransportKind === "supabase" ? "online" : "local tabs"} · room <b className="tracking-widest text-gold">{arenaUi.code}</b></p>
                  <p>
                    You: pool {arenaMe?.pool ?? 100}{arenaMe?.alive ? "" : " · eliminated — spectating"}
                    {" | "}Alive: {Object.values(arenaUi.players).filter((p) => p.alive).length}/{Object.keys(arenaUi.players).length}
                  </p>
                  <ul className="text-[11px] space-y-0.5">
                    {arenaStandings(arenaUi).map((p) => (
                      <li key={p.id}>{p.place != null ? `#${p.place} ` : ""}{p.name}{p.id === arenaUi.localId ? " (you)" : ""} — pool {p.pool}{p.alive ? "" : " · OUT"}</li>
                    ))}
                  </ul>
                  <div className="flex gap-2 pt-1">
                    <button type="button" onClick={() => setArenaPanelOpen(true)} className="px-2.5 py-1 rounded-lg bg-panel border border-plum hover:bg-aurora text-xs font-bold text-cream">Arena room</button>
                    <button type="button" onClick={leaveArena} className="px-2.5 py-1 rounded-lg bg-panel border border-plum hover:bg-aurora text-xs font-bold text-cream">Leave arena</button>
                  </div>
                </div>
              )}
              {opponent.kind === "ghost" && opponent.placed?.length > 0 && (
                <MiniBackpack placed={opponent.placed} flashKey={enemyFlashKey} style={{ maxWidth: 280, marginTop: 8 }}
                  onItemEnter={(item, def, ev) => showTip(def, ev, null, true, def.type === "weapon" ? weaponStats(opponent.placed ?? [], item) : null)}
                  onItemMove={trackTip}
                  onItemLeave={() => setHoverDef(null)} />
              )}
            </div>

            <div className="rounded-xl border border-plum/55 bg-panel/85 p-2.5">
              <h3 className="font-bold text-xs uppercase tracking-wider text-lavender mb-1.5">Share your build as a ghost</h3>
              <div className="flex gap-1.5 items-center">
                <input value={ghostName} onChange={(e) => setGhostName(e.target.value)}
                  aria-label="Your ghost build name" maxLength={24}
                  className="flex-1 min-w-0 bg-black/40 border border-plum rounded-lg px-2.5 py-1 text-xs text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD97D]" placeholder="Your name" />
                <button onClick={saveMyGhost} disabled={inBattle || !weapons.length} className="px-2.5 py-1 rounded-lg bg-panel-raised border border-plum hover:bg-aurora disabled:opacity-70 font-bold text-xs shrink-0 cursor-pointer">
                  Save ghost
                </button>
              </div>
              {notice && <p className="text-gold text-xs mt-1.5">{notice}</p>}
            </div>
          </div>

          {/* Pinned battle actions: always visible, never covered by scrolling content */}
          <div className="shrink-0 mt-2.5 pt-2.5 border-t-2 border-plum/60 bg-void/70 rounded-b-xl px-1 pb-1">
            {phase !== "result" && (
              <button id="battle-start-btn" onClick={mode === "arena" ? lockArenaBuild : mode === "live" ? lockLiveBuild : startBattle}
                disabled={mode === "arena"
                  ? (!arenaUi || arenaUi.phase !== "prep" || arenaMe?.alive !== true || arenaLocked || !!held)
                  : mode === "live" ? (!matchUi || matchUi.phase !== "prep" || matchUi.myLocked || !!held) : inBattle || !!held}
                className="w-full py-3 rounded-xl btn-primary disabled:opacity-70 disabled:cursor-not-allowed text-lg font-black cursor-pointer">
                {mode === "arena"
                  ? (!arenaUi || arenaUi.phase === "lobby" ? "Waiting to start…" : arenaMe && !arenaMe.alive ? "Spectating" : arenaLocked ? "Locked ✓ — waiting…" : `Lock Build · ${prepSeconds}s`)
                  : mode === "live"
                    ? (matchUi?.phase === "lobby" ? "Waiting for opponent…" : matchUi?.myLocked ? "Locked ✓ — waiting…" : `Lock Build · ${prepSeconds}s`)
                    : `Start Battle · ${prepSeconds}s`}
              </button>
            )}
            {phase === "result" && (
              <button id="battle-start-btn" onClick={isLiveMode ? undefined : () => handleNextRound()} disabled={isLiveMode} className="w-full py-3 rounded-xl btn-primary text-lg font-black disabled:opacity-70 cursor-pointer">
                {isLiveMode ? ((mode === "arena" ? arenaUi?.phase : matchUi?.phase) === "match-end" ? "Match over" : "Waiting for opponent…") : lives <= 0 ? "Restart Run" : "Next Round"}
              </button>
            )}
            <p className="text-cream/90 text-xs mt-2 leading-relaxed">
              {held ? (
                "Place or sell the item you're holding first."
              ) : inBattle ? (
                "Battle in progress…"
              ) : !weapons.length ? (
                "No weapon placed — you'll fight bare-handed (1–2 dmg every 1.4s)."
              ) : (
                <span className="inline-flex items-center gap-1 flex-wrap">
                  <span>Tip: weapons next to</span>
                  <GameIcon name="anvil" className="w-3.5 h-3.5 text-gold inline-block" />
                  <span>buffs/gems hit harder; next to</span>
                  <GameIcon name="poison" className="w-3.5 h-3.5 text-poison inline-block" />
                  <span>poison items they poison.</span>
                </span>
              )}
            </p>
            {phase === "result" && battle && (
              <div className={`mt-2.5 p-3 rounded-xl text-center text-base font-black border-2 ${battle.result === "win" ? "bg-void border-heal text-cream" : "bg-void border-danger text-cream"}`}>
                {isLiveMode ? ((mode === "arena" ? arenaUi?.phase : matchUi?.phase) === "match-end" ? "Match over" : "Result sent — waiting for opponent…") : lives <= 0 ? "Game over - run health depleted!" : battle.result === "win" ? `Victory! Next round pays ${goldForRound(round + 1)} gold.` : `Defeat! You took ${runLossDamage(round, battle.enemy.hp)} run damage.`}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Touch / mobile sticky Held-Item Action Bar: Rotate, Stash, Sell, Cancel without keyboard/right-click */}
      {held && !inBattle && (() => {
        const hdef = defById(held.defId);
        const hdims = dimsOf(hdef, held.rot);
        const rotatable = hdef.w !== hdef.h || !!hdef.mask;
        const sellable = !hdef.unsellable;
        const sellGold = sellable ? sellPriceOf(hdef) : 0;
        return (
          <div
            onPointerDown={(ev) => ev.stopPropagation()}
            className="lg:hidden fixed inset-x-2 bottom-[max(8px,env(safe-area-inset-bottom))] z-50 rounded-2xl bg-void/96 border-2 border-gold shadow-[0_12px_32px_rgba(0,0,0,0.85)] backdrop-blur-md p-2.5"
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="w-9 h-9 rounded-lg bg-panel border border-plum/70 flex items-center justify-center shrink-0">
                <ItemIcon def={hdef} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-xs text-cream truncate">{hdef.name}</span>
                  <span className="text-[11px] font-bold text-gold shrink-0">{hdims.w}×{hdims.h}</span>
                </div>
                <p className="text-[11px] text-lavender truncate">Tap a glowing slot to place · {hdef.desc}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {rotatable && (
                <button
                  type="button"
                  onClick={() => rotateHeld(1)}
                  className="flex-1 min-h-[40px] px-2.5 py-1.5 rounded-xl bg-panel-raised border border-portal/70 text-portal font-black text-xs cursor-pointer active:scale-95"
                >
                  Rotate 90°
                </button>
              )}
              {held.source === "backpack" && (
                <button
                  type="button"
                  onClick={returnHeldToStash}
                  className="flex-1 min-h-[40px] px-2.5 py-1.5 rounded-xl bg-panel-raised border border-plum text-cream font-black text-xs cursor-pointer active:scale-95"
                >
                  Stash
                </button>
              )}
              {sellable && (
                <button
                  type="button"
                  onClick={sellHeld}
                  className="flex-1 min-h-[40px] px-2.5 py-1.5 rounded-xl bg-gold/20 border border-gold text-gold font-black text-xs cursor-pointer active:scale-95"
                >
                  Sell +{sellGold}g
                </button>
              )}
              <button
                type="button"
                onClick={cancelHeld}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-danger/20 border border-danger/70 text-danger-soft font-black text-xs cursor-pointer active:scale-95"
              >
                Cancel
              </button>
            </div>
          </div>
        );
      })()}

      {/* Recipe Book drawer (top-right, hidden by default) */}
      {recipesOpen && (
        <>
          <div className="fixed inset-0 bg-black/55 z-[65]" onClick={() => setRecipesOpen(false)} aria-hidden="true" />
          <aside className="recipes-drawer" aria-label="Recipe Book">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xl font-black text-cream">Recipe Book</h3>
              <button type="button" onClick={() => setRecipesOpen(false)} className="px-3 py-1.5 rounded-lg bg-panel-raised border border-plum hover:bg-[#4a3d80] font-bold text-sm">Close</button>
            </div>
            <div className="space-y-2">
              {RECIPES.map((recipe) => {
                const rdef = defById(recipe.result);
                const ok = canMerge(stash, placed, recipe);
                const rKey = `${recipe.result}:${recipe.components.join("+")}`;
                const remaining = new Map<string, number>();
                for (const id of ownedDefIds) remaining.set(id, (remaining.get(id) || 0) + 1);
                return (
                  <div key={rKey} className="bg-black/30 border border-plum rounded-lg p-2 text-sm">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xl"><ItemIcon def={rdef} /></span>
                      <b className="text-cream">{rdef.name}</b>
                      <span className="text-muted text-xs">{rdef.desc}</span>
                    </div>
                    <div className="flex gap-1.5 flex-wrap mt-1.5 items-center">
                      {recipe.components.map((c, i) => {
                        const cdef = defById(c);
                        const left = remaining.get(c) || 0;
                        const have = left > 0;
                        if (have) remaining.set(c, left - 1);
                        return <span key={i} className={`px-1.5 py-0.5 rounded border text-xs ${have ? "border-heal text-heal" : "border-danger/60 text-danger-soft"}`}>{have ? "✓" : "✗"} {cdef.name}</span>;
                      })}
                      {(recipe.catalysts || []).map((c, i) => {
                        const cdef = defById(c);
                        return <span key={"cat" + i} className="px-1.5 py-0.5 rounded border border-stamina/70 text-stamina text-xs" title="Catalyst: shown, not consumed">Catalyst (kept): {cdef.name}</span>;
                      })}
                      <span className="text-muted">→</span>
                      <span className={`px-1.5 py-0.5 rounded border text-xs ${ok ? "border-gold text-cream" : "border-plum text-muted"}`}>{rdef.name}</span>
                      <button onClick={() => doMerge(recipe)} disabled={!ok || inBattle || !!held}
                        className="ml-auto px-2.5 py-1 rounded-lg bg-panel-raised hover:bg-aurora disabled:opacity-70 font-semibold text-xs">
                        Merge
                      </button>
                    </div>
                    {recipe.note && <div className="text-muted text-xs mt-1 italic">{recipe.note}</div>}
                  </div>
                );
              })}
            </div>
          </aside>
        </>
      )}

      {promptRecipe && (
        <>
          <div className="fixed inset-0 bg-black/55 z-[70]" onClick={() => setDismissedReadyKey(readyKey)} aria-hidden="true" />
          <div className="fixed inset-0 z-[71] flex items-center justify-center pointer-events-none px-4">
            <div className="panel pointer-events-auto max-w-sm w-full p-4 text-center" role="dialog" aria-modal="true" aria-label="Recipe ready">
              <h3 className="flex items-center justify-center gap-2 font-black text-lg text-cream"><svg className="w-6 h-6 text-[#FF7A45]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 4-3 5.5-3 8a3 3 0 0 0 6 0c0-1-.5-2-.5-2s3 1.8 3 5a5.5 5.5 0 0 1-11 0C6.5 8 11 6 12 2z"/></svg>Recipe ready!</h3>
              <p className="text-sm text-cream/85 mt-1">All the pieces are on your board. Combine them?</p>
              <div className="flex items-center justify-center gap-2 my-3 flex-wrap">
                {promptRecipe.components.map((c, ci) => (
                  <span key={ci} className="flex flex-col items-center gap-1">
                    <span className="text-3xl"><ItemIcon def={defById(c)} /></span>
                    <span className="text-[11px] text-cream/80">{defById(c).name}</span>
                  </span>
                ))}
                <span className="text-gold font-black text-xl px-1">→</span>
                <span className="flex flex-col items-center gap-1">
                  <span className="text-3xl"><ItemIcon def={defById(promptRecipe.result)} /></span>
                  <b className="text-[11px] text-cream">{defById(promptRecipe.result).name}</b>
                </span>
              </div>
              {promptRecipe.note && <p className="text-sm text-lavender italic">{promptRecipe.note}</p>}
              {readyRecipesNow.length > 1 && (
                <p className="text-xs text-lavender mt-1">+{readyRecipesNow.length - 1} more recipe{readyRecipesNow.length > 2 ? "s" : ""} ready — merge anytime from the Recipe Book (top bar).</p>
              )}
              <div className="flex gap-2 justify-center mt-4">
                <button type="button" onClick={() => { doMerge(promptRecipe); setDismissedReadyKey(readyKey); }} disabled={inBattle || !!held}
                  className="px-4 py-2 rounded-lg btn-primary font-black disabled:opacity-70">Combine now</button>
                <button type="button" onClick={() => setDismissedReadyKey(readyKey)}
                  className="px-4 py-2 rounded-lg bg-panel-raised border border-plum text-cream font-bold hover:bg-panel">Later</button>
              </div>
              <p className="text-[11px] text-lavender mt-2">The result lands in your stash. You can still merge later from the Recipe Book.</p>
            </div>
          </div>
        </>
      )}

      {builderOpen && (
        <BuildBuilder slots={deckData.slots} equipped={deckData.equipped}
          isSignedIn={Boolean(auth.userId)}
          authorName={liveDisplayName}
          communityDecks={communityDecks}
          communityLoading={communityLoading}
          onRefreshCommunity={() => void loadCommunityDecks()}
          onPostBuild={handlePostCommunityDeck}
          onSlotChange={updateDeckSlot} onEquip={equipDeck} onClose={() => setBuilderOpen(false)} />
      )}

      {livePanelOpen && (
        <LiveRoomPanel matchUi={matchUi} transportKind={liveTransportKind}
          prepSeconds={livePrepChoice} onPrepSecondsChange={changeLivePrep}
          onCreate={(code) => void startLiveRoom(code, "host")}
          onJoin={(code) => void startLiveRoom(code, "guest")}
          onLeave={leaveLive} onClose={() => setLivePanelOpen(false)} />
      )}

      <Suspense fallback={null}>
        {arenaPanelOpen && (
          <LiveArenaPanel arenaUi={arenaUi} transportKind={arenaTransportKind} playerName={liveDisplayName}
            prepSeconds={arenaPrepChoice} onPrepSecondsChange={changeArenaPrep}
            onCreate={(code, name, prep) => void startArenaRoom(code, "host", name, prep)}
            onJoin={(code, name) => void startArenaRoom(code, "guest", name)}
            onStart={startArenaMatch} onLock={lockArenaBuild}
            onRematch={() => { const s = arenaSessionRef.current; if (!s) return; const m = s.requestRematch(); if (m) arenaTransportRef.current?.send(m); setArenaUi({ ...s.state }); syncArenaRef.current(s.state); }}
            onLeave={leaveArena} onClose={() => setArenaPanelOpen(false)} />
        )}

        {settingsOpen && (
          <SettingsPanel volumes={soundVolumes} muted={soundMuted} profile={auth.profile} email={auth.email}
            onVolume={changeVolume} onToggleMute={toggleSound}
            onLogin={() => setAuthOpen(true)} onLogout={() => void signOut()}
            onClose={() => setSettingsOpen(false)} />
        )}
        {authOpen && (
          <AuthPanel profile={auth.profile} email={auth.email} reason={authReason}
            onClose={closeAuth}
            onSignedIn={() => { closeAuth(); }} />
        )}
        {leaderboardOpen && (
          <LeaderboardPanel rows={leaderboardRows} loading={leaderboardLoading} myId={auth.userId}
            myPlace={myLeaderboardPlace > 0 ? myLeaderboardPlace : null} error={leaderboardError}
            onLogin={supabaseConfigured && !auth.userId ? () => { setLeaderboardOpen(false); openAuth("Log in to track your rank & climb the leaderboard."); } : undefined}
            onRefresh={() => void loadLeaderboard()} onClose={() => setLeaderboardOpen(false)} />
        )}
      </Suspense>

      {mode === "arena" && arenaUi?.phase === "match-end" && (
        <>
          <div className="fixed inset-0 bg-black/60 z-[72]" aria-hidden="true" />
          <div className="fixed inset-0 z-[73] flex items-center justify-center pointer-events-none px-4">
            <div className="panel pointer-events-auto max-w-md w-full p-5 text-center" role="dialog" aria-modal="true" aria-label="Arena result">
              <h3 className="font-black text-2xl text-cream">
                {arenaUi.draw ? "Draw!" : arenaUi.winnerId === arenaUi.localId ? "You are the last player standing — arena champion!" : `${arenaUi.winnerId ? (arenaUi.players[arenaUi.winnerId]?.name || "Opponent") : "Opponent"} wins the arena`}
              </h3>
              <ul className="text-left text-sm text-lavender space-y-1 mt-3">
                {arenaStandings(arenaUi).map((p) => (
                  <li key={p.id}>{p.place != null ? `#${p.place} ` : ""}{p.name}{p.id === arenaUi.localId ? " (you)" : ""} — pool {p.pool}</li>
                ))}
              </ul>
              <div className="flex gap-2 justify-center mt-4">
                <button type="button" disabled={!!arenaUi.localId && !!arenaUi.players[arenaUi.localId]?.rematch}
                  onClick={() => { const s = arenaSessionRef.current; if (!s) return; const m = s.requestRematch(); if (m) arenaTransportRef.current?.send(m); setArenaUi({ ...s.state }); syncArenaRef.current(s.state); }}
                  className="px-4 py-2 rounded-lg btn-primary font-black disabled:opacity-60">
                  {arenaUi.localId && arenaUi.players[arenaUi.localId]?.rematch ? "Rematch voted ✓" : "Vote rematch"}
                </button>
                <button type="button" onClick={() => { leaveArena(); setScreen("menu"); }}
                  className="px-4 py-2 rounded-lg bg-panel-raised border border-plum hover:bg-aurora font-bold text-sm text-cream">Leave to menu</button>
              </div>
            </div>
          </div>
        </>
      )}

      {mode === "live" && matchUi?.phase === "match-end" && (
        <>
          <div className="fixed inset-0 bg-black/60 z-[72]" aria-hidden="true" />
          <div className="fixed inset-0 z-[73] flex items-center justify-center pointer-events-none px-4">
            <div className="panel pointer-events-auto max-w-md w-full p-5 text-center" role="dialog" aria-modal="true" aria-label="Match result">
              <h3 className="font-black text-2xl text-cream">
                {matchUi.winnerId ? (matchUi.winnerId === matchUi.localId ? "You win the match!" : `${matchUi.peerName || "Opponent"} wins`) : "Draw!"}
              </h3>
              <p className="text-sm text-lavender mt-2">
                You {matchUi.localId ? (matchUi.players[matchUi.localId]?.score ?? 0) : 0} — {matchUi.peerId ? (matchUi.players[matchUi.peerId]?.score ?? 0) : 0} {matchUi.peerName || "Opponent"}
                {" · "}{matchUi.endReason === "lives" ? "lives out" : matchUi.endReason === "forfeit" ? "forfeit" : "rounds complete"}
              </p>
              <div className="flex gap-2 justify-center mt-4">
                <button type="button" disabled={!!matchUi.localId && !!matchUi.rematchVotes[matchUi.localId]}
                  onClick={() => { const s = liveSessionRef.current; if (!s) return; const m = s.requestRematch(); if (m) liveTransportRef.current?.send(m); setMatchUi({ ...s.state }); syncLiveRef.current(s.state); }}
                  className="px-4 py-2 rounded-lg btn-primary font-black disabled:opacity-60">
                  {matchUi.localId && matchUi.rematchVotes[matchUi.localId] ? "Rematch requested…" : "Rematch"}
                </button>
                <button type="button" onClick={() => { leaveLive(); setScreen("menu"); }}
                  className="px-4 py-2 rounded-lg bg-panel-raised border border-plum hover:bg-aurora font-bold text-sm text-cream">Leave to menu</button>
              </div>
            </div>
          </div>
        </>
      )}

      {arenaChest && (phase === "result" || (mode === "arena" && arenaUi?.phase === "prep")) && (
        <>
          <div className="fixed inset-0 bg-black/60 z-[72]" aria-hidden="true" />
          <div className="fixed inset-0 z-[73] flex items-center justify-center pointer-events-none px-4">
            <div className="panel pointer-events-auto max-w-lg w-full p-4 text-center" role="dialog" aria-modal="true" aria-label="Magic Chest">
              <h3 className="flex items-center justify-center gap-2 font-black text-xl text-cream"><svg className="w-7 h-7 text-gold" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8S8 8 8 5.5 12 4 12 8zm0 0s4 0 4-2.5S12 4 12 8z"/></svg>Magic Chest!</h3>
              <p className="text-sm text-lavender mt-1">Victory reward — pick one prize:</p>
              <div className="grid grid-cols-3 gap-2 mt-3">
                {arenaChest.map((defId) => {
                  const d = defById(defId);
                  return (
                    <button key={defId} type="button" onClick={() => claimArenaChest(defId)} className="bg-void/90 border-2 border-gold rounded-xl p-3 hover:bg-panel-raised text-center">
                      <span className="text-4xl block"><ItemIcon def={d} /></span>
                      <span className="block font-black text-sm text-cream mt-1 leading-tight">{d.name}</span>
                      <span className="block text-[11px] text-lavender leading-tight mt-0.5">{d.desc}</span>
                    </button>
                  );
                })}
              </div>
              <button type="button" onClick={() => claimArenaChest(null)} className="mt-3 px-4 py-2 rounded-lg bg-panel-raised border border-plum hover:bg-aurora font-bold text-sm text-cream">Take 8 gold instead</button>
            </div>
          </div>
        </>
      )}

      {guideDrawer}
      {leaveMenuModal}

      <footer className="shrink-0 text-center text-lavender text-xs py-2 px-4 bg-void border-t border-plum/40">
        Isekai Inventory — Pocket-Sekai Auto Battles. Inspired by Backpack Battles/Wars-style auto-battlers. Not affiliated with Playsaurus/PlayWithFurcifer. · React + Vite + Tailwind · Supabase-ready ghosts
      </footer>
    </div>
  );
}

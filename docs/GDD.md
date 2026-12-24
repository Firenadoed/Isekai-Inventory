# Isekai Inventory — Game Design Document

**Version:** 0.2 · **Updated:** 2026-12-24 · [Features](#feature-index) · [Decisions](#decisions) · [Change log](#change-log)

## Summary

Isekai Inventory (*Pocket-Sekai Auto Battles*) is a browser-based spatial inventory auto-battler where players pack weapons, armor, food, potions, companions, and gemstones into a bag-expanded grid between timed shop rounds, then watch deterministic auto-battles play out against monster archetypes, async player ghosts, or live opponents.

| | |
|---|---|
| **Genre / camera** | Spatial inventory auto-battler / 2D top-down UI |
| **Audience** | Strategy, roguelike, and *Backpack Battles*-style auto-battler fans |
| **Platforms / input** | Web browser (desktop & responsive mobile) / mouse, keyboard shortcuts, touch |
| **Session** | ~10–18 min for an 18-round solo run; optional Endless Mode beyond R18 |
| **Engine** | React 19 + TypeScript + Vite 6 + Tailwind v4 + Three.js (lazy trails) + Supabase |
| **Scope** | Playable web game with 4 modes (Adventure, Ghost Arena, Live 1v1, Arena Brawl) |
| **References** | *Backpack Battles*, *Backpack Hero*, *Teamfight Tactics* |

## Pillars

1. **Spatial packing is the build.** Every cell matters: unlocking bag tiles, rotating shapes, aligning star-buff patterns, and socketing gems turn a loose pile of items into an engine.
2. **Readable under clock pressure.** Prep rounds run on a timer, so slot availability, recipe eligibility, and next-opponent traits must read at a glance without modal digging.
3. **Deterministic, replayable combat.** The battle engine is headless and seeded—identical builds and seeds replay byte-identically across solo runs, ghosts, and live lobbies.
4. **Clear win arc with endless headroom.** Solo runs culminate in a Round 18 Run Victory milestone, then optionally transition into scaling Endless Mode for high-score chasing.

## Core loop

```
[Shop & Pack (timed prep)] --> [Auto-Battle (0.1s ticks)] --> [Result & Loss Tips]
            ^                                                          |
            +---------- Round gold + bonus loot / Run HP update -------+
```

- **Seconds:** Draft from the shop, rotate/drop items onto unlocked bag cells, align star patterns, socket gems, and trigger merge recipes before the prep clock expires.
- **Minutes:** Watch weapons, food, potions, and status effects resolve in real time; read damage breakdown and loss-cause tips; pivot counters for the next opponent's archetype.
- **Session:** Survive to Round 18 for Run Victory (or push Endless Mode), climb Elo in Live 1v1 / Arena Brawl, and publish ghost builds to the shared pool.

## Feature index

| Feature | Status | Summary | Docs |
|---|---|---|---|
| Backpack Grid | implemented | Bag-unlocked spatial grid, item shapes/rotation, star synergies, gem sockets, and stash/sell controls. | [design](features/backpack-grid/design.md) |
| Shop & Crafting | implemented | Timed prep shop with round gold, rerolls, reserves, sales, 5-tier gems, and merge recipes. | [design](features/shop-and-crafting/design.md) |
| Auto-Battle | implemented | Deterministic tick combat, stamina/status effects, monster kits, run HP pool, and R18 victory + Endless scaling. | [design](features/auto-battle/design.md) |
| Ghost Arena | implemented | Async PvP against a rolling 20-player Supabase build pool per round. | — |
| Live 1v1 | implemented | Synchronized 15-round seeded duel (Monster, PvP on R4/8/12, Demon Lord race on R15) with Elo. | [plan](LIVE_1V1_PLAN.md) |
| Arena Brawl | implemented | 2–4 player last-standing lobby with PvP every 5th round, spectating, Magic Chest rewards, and Elo. | — |
| Deck Builder | implemented | Sandbox pack editor for prototyping and testing builds outside a run. | — |
| Ranked Accounts & Leaderboard | implemented | Supabase Auth accounts, Elo ratings, ghost sharing, and global leaderboard. | — |

## Milestones

- **M1 — Playable Solo Core (done):** Grid packing, shop, recipes, deterministic battle engine, monster rounds.
- **M2 — Async & Live Multiplayer (done):** Supabase Ghost Arena, Live 1v1, Arena Brawl, Elo leaderboard.
- **M3 — UX Polish & Core-Loop Tuning (done):** Impeccable UI audit (17/20), multi-cell balance, recipe hover previews, slot clarity, monster archetype kits, R18 victory + Endless scaling, smart loss-cause tips.
- **M4 — Ongoing Balance & Content (next):** Hero/class identity pass, expanded boss mechanics, and telemetry-driven item tuning.

## Decisions

| ID | Date | Decision | Why |
|---|---|---|---|
| D-001 | 2026-12-17 | Bag tiles unlock cells inside a fixed grid rather than giving all cells upfront. | Makes economy and spatial expansion a continuous mid-run tradeoff. |
| D-002 | 2026-12-17 | Keep `src/game/battle.ts` headless and deterministic via seeded `b.rng`. | Guarantees byte-identical replays for Ghost Arena, Live 1v1, and Arena Brawl. |
| D-003 | 2026-12-17 | Allow crafting recipes to consume gems directly from weapon/armor sockets. | Removes tedious manual unsocketing under the prep timer. |
| D-004 | 2026-12-24 | Keep a timed solo prep clock (paused while holding an item or confirm dialog). | Preserves drafting tension and pace while preventing unfair drops mid-drag. |
| D-005 | 2026-12-24 | End solo progression at Round 18 Run Victory with an opt-in Endless Mode. | Gives solo runs a clear win goal without capping high-roll builds. |

## Open questions

- `[ASSUMPTION]` Hero/traveller classes (e.g. Wanderer) are currently cosmetic identity rather than distinct passive skill trees—confirm whether class-specific starting kits or passives are planned for M4.
- `[ASSUMPTION]` Core-loop features currently keep `design.md` notes only (no separate `implementation.md` / `testing.md` files)—confirm if per-feature implementation/testing docs are wanted as M4 work starts.

## Change log

- **2026-12-24 (v0.2):** Initial GDD and core-loop feature design notes (`backpack-grid`, `shop-and-crafting`, `auto-battle`) drafted from the playable codebase.

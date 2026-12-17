# Isekai Inventory — Project Context for Agents

> **Read this file first.** It records what was built, decided, researched, and
> verified so far, in chronological/design order, so a fresh agent session does
> not need the conversation history. Companion docs: `REFRAME.md` (design
> reframing + roadmap), `README.md` (player-facing run/setup instructions —
> note it is slightly stale on drag-and-drop, this file is authoritative),
> `supabase/schema.sql` (database schema).
>
> Last updated: 2026-12-16. Project root: `E:\backpack-wars` (folder name
> unchanged; display title renamed to **Isekai Inventory — Pocket-Sekai Auto
> Battles** 2026-12-15, def ids / saved ghost data unchanged).
> **LANDED 2026-12-15:** rename + Portal Twilight colour scheme (§8c, build ✓,
> dev-server spot-check ✓); REFRAME steps 2–6 previously landed and verified
> (§8b). Dev server normally at http://127.0.0.1:5173 (start it with
> `npm.cmd run dev` if down).
> **Agents MUST follow the update protocol in §11 — no change counts as done
> until this file is updated in the same session.**

---

## 1. What this project is

**Isekai Inventory — Pocket-Sekai Auto Battles** (display rename 2026-12-15
from the working title in §7 history; item def ids, mechanics and saved ghost
data unchanged). A web **inventory-management auto-battler** prototype inspired
by *Backpack Battles* (by PlayWithFurcifer): buy items, arrange them on a
backpack grid, then watch them auto-fight an opponent. It is an original
fan-made prototype —
**not affiliated with Playsaurus/PlayWithFurcifer**, and no game assets,
sprites, or wiki text are copied into the repo (emoji + hand-written CSS only).

Core loop today: Shop (gold, reroll) → place/drag items on a 6×4 backpack →
adjacency synergies modify weapons → auto-battle vs a monster or another
player's saved **ghost build** → win/lose lives across endless scaling rounds.
Async ghost multiplayer is supported locally (localStorage + seeded builds)
and optionally online via Supabase (free Postgres).

## 2. Tech stack & hard constraints

- **React 19 + Vite 6 + Tailwind CSS v4**, plain JavaScript/JSX (no TypeScript).
  - Rust (WASM/Bevy/macroquad) was considered and rejected for v1: DOM/JS is
    far faster for a grid-inventory UI; Rust compiles and debugs slower in
    browser. Revisit only as a learning/porting exercise.
  - Canvas engines (Phaser/Pixi) were rejected: inventory/shop UI is DOM-native.
- **Use `npm.cmd`, never `npm.ps1`** — PowerShell execution policy blocks it
  on this machine. Node v26, npm 11.
- **Stable identities:** item `defId`s and the saved-ghost layout shape
  `{defId, x, y, rot}` must never break — they are persisted in
  localStorage/Supabase. Display names may change; ids may not.
- **Never put a Supabase `service_role` key in browser code.** Only the anon
  key (`VITE_SUPABASE_ANON_KEY`) via `.env.local` (see `.env.example`).
- Rooms/servers: async ghosts need no live server. Live 1v1 was deliberately
  deferred (see §9).

## 3. File map (current, verified)

```
index.html            Vite entry (div#root -> /src/main.jsx)
vite.config.js        react() + tailwindcss() plugins
package.json          scripts: dev | build | preview   (v0.2.0)
.env.example          Supabase env template (URL + anon key)
src/
  main.jsx            React root render
  App.jsx             ALL UI in one component: header stats, shop, backpack
                      grid, stash, synergy panel, opponent picker, ghost
                      sharing, held-item bar, drag ghost, full-screen battle
                      stage (PARA-style arena), stat plates, battle log
  index.css           Tailwind import + custom CSS: Portal Twilight `:root`
                      tokens (COLOR_SCHEME.md §5), rarity fills,
                      .bp-grid/.bp-cell/.placed-item, twilight battle-stage
                      arena, semantic hp/stamina bars, floaters, attack
                      projectile/slash keyframes, shake, chara bob/hurt
  game/
    items.js          Item defs (434: 26 original + 408 parity expansion, §8e),
                      grid helpers (cellsOf/canPlace/dimsOf), sanitizeLayout,
                      STAR_PATTERNS + targetsForItem, weaponStats (data-driven),
                      resolveSupports, tier-first shop draw (SHOP_TIER_WEIGHTS /
                      randomShopDef), makeMonster, combatantFromPlaced. The
                      staged items-expansion.js was merged in and deleted (§8e)
    battle.js         Symmetrical tick engine: createBattle/tickBattle,
                      weapon cooldowns, block, poison ticks, trigger engine
                      (per-instance ICDs), potion overheal fix, attack visual events
                      (with effectKind/effectElement), floaters, flash tracking,
                      pause/speed support
    effects.js        Pure weapon -> attack-effect sprite preset mapping
                      (effectForWeapon / presetForEvent; TRAIL_COLORS +
                      trailColorForElement + travelMsForSpeed shared trail
                      helpers; sheets in public/assets/effects/, licences in
                      its README-license.txt)
  components/
    AttackEffects.jsx DOM/CSS sprite-strip attack overlay over the battle stage
                      (projectile flight + impact/crit/blocked/miss bursts;
                      SVG dashed trail kept only as particle fallback)
    TrailRenderer.jsx Three.js pooled particle trail canvas over the battle
                      stage (lazy-imported `three`, ortho camera via
                      ResizeObserver, additive ShaderMaterial points,
                      rAF idle-stopped, disposed on unmount)
    ghosts.js         Ghost data layer: localStorage save/load + seeded
                      builds + optional Supabase REST (builds/matches)
supabase/schema.sql   Postgres schema: builds + matches, RLS demo policies
public/assets/items/  Item PNGs for ALL 434 defs (256px max): 46 Antahonist
                      48 Chibi Weapons & Armor Icons + 138 CC0-pack icons
                      (Kenney Food Kit / Board Game Icons / Game Icons and
                      expansion; Pixemith Free Item Icon Pack; Kettoman sheet
                      slices) + 185 licence-verified pack icons (§8g) + 40
                      fallback-bundle pack icons (§8j) + 25 generated
                      fallbacks from tools/generate-fallback-icons.py.
                      README-license.txt records every licence + the full
                      file->def mapping.
tools/                generate-fallback-icons.py (regenerates the generated
                      fallback PNGs from items.js - NOTE: regenerating now
                      overwrites all 250 listed defs, so do not re-run it
                      wholesale after §8g) + replace-fallback-art.py
                      (reproducible §8g crop/recolour pass from the
                      downloaded archives) + crop-fallback-pack.py
                      (reproducible §8j pass from fallback-assets-packs.zip)
public/assets/enemies/ Licensed enemy PNGs, 86 files (TrulyMalicious Cute
                      Monster Sets #1+#2 free, CC-BY 4.0; SpriteCanvas CC0
                      sheets sliced; Pixel Farm Animals boar §8j; Pixemith
                      CC0 + Malvasol commercial packs §8n, 70 new variants)
                      + README-license.txt (licence text + sheet coordinates
                      + file->enemyId mapping for every PNG); every roster
                      enemy now has an `asset` (monogram is fallback only)
legacy-vanilla/       FIRST version in pure JS (index.html/style.css/game.js)
                      kept for reference; do not extend it
REFRAME.md            Design document: expert reframing, findings, roadmap
README.md             Player-facing docs (run, Supabase setup, synergy rules)
CONTEXT.md            THIS FILE
```

## 4. How the game currently works (implemented & verified)

### Prep phase (shop / backpack)
- Start: 13 gold (wiki), round 1, 30 player HP (fixed, `PLAYER_MAX_HP` —
  wiki HP-by-round table deliberately NOT adopted), 5 lives.
  Round income is the wiki round-only table (`GOLD_BY_ROUND` /
  `goldForRound` in items.js, §5 gold research): 13,13,15,10,11,11,12,22,13,
  18,14,14,15,15,16,16,16,16 for rounds 1–18, clamped to 16 beyond. Unspent
  gold carries over; **no interest, no win bonus** (homebrew economy removed).
  Placed gold items add shop-entered income on top (see Items below).
- Shop: **3 slots** (user direction; wiki offers 5), **tier-first** draw
  (`randomShopDef` + `SHOP_TIER_WEIGHTS` in items.js, §8e balance pass):
  pick a rarity tier with slot weights common 70 / rare 25 / epic 5 /
  legendary 5 (renormalised over tiers with defs; no def currently carries
  `legendary` — intended-legendary defs are recorded as epic), then a
  uniform random non-`recipeOnly` def of that tier. Per-def chance is
  tierWeight/tierCount, so odds no longer shift as the pool grows.
  Reroll (`rerollCostForCount`): 1g for the first four rerolls of a shop
  visit, then 2g; resets each round; replaces **sold slots only** (user
  rule) via pure `rerollShopSlots` — bought slots stay sold (no immediate
  refill), unsold/reserved slots never replaced. Each fresh slot rolls a
  10% **sale** (`sale:true`, price = ceil(price/2), shown struck-through).
  **Reserve:** per-slot `reserved` flag toggled by a Reserve/Locked button
  on the card; reserved slots survive rerolls and next-round refreshes
  (`carryReservedShop` keeps them in place); buying clears the reserve.
  Sell value is half price **rounded up** (`sellPriceOf` = ceil(price/2),
  so sale items resell for exactly their purchase price), except defs with
  a flat `sellValue` override (Bunch of Coins: 5g). Per-round rarity odds
  from the wiki table are still NOT implemented (fixed tier weights kept).
- **Placement — both drag and click work:**
  - Pointer-drag from stash or from a placed item: a footprint-sized ghost
    follows the cursor; backpack cells preview green (fits) / red (blocked)
    via the same hover logic; release valid = place, release invalid/outside
    = return to origin (backpack) or stash. Pointer-based (not HTML5 DnD) so
    touch works (`touch-none` on draggable items).
  - Plain press-release (no move) = click-to-pick-up, then click a cell to
    place (existing flow preserved; keyboard activation via `detail===0`
    click also works). `R` rotates held item (even mid-drag), `Esc`/Put-back
    returns it, Sell button pays half price (floor, min 1).
- Grid is a fixed **6×4 rectangle**; footprints are shape **masks**
  (`maskOf` in items.js): defs may carry `mask: [[dx,dy],…]` (L-shapes: Pan,
  Kusanagi, Searing Pan), absent = full `w×h` rectangle (back-compat).
  `cellsOf`/`canPlace`/`sanitizeLayout`/`starCellsOf` and all rendering work
  off masks; boolean `rot` rotates offsets 90° (`[dx,dy]→[maxY−dy,dx]`), which
  for rectangles reduces exactly to the old w/h swap. No facing direction.
- **Socketing is real:** placed items may carry `sockets: [gemDefId,…]`
  (max = host `sockets`; gem defs are ruby/topaz/sapphire, `gem:true`).
  Holding a gem and dropping/clicking it on a friendly weapon with a free
  socket sockets it; socket chips on the item unsocket back to stash.
  `sanitizeLayout` validates gem ids/counts/host and rejects invalid layouts;
  old layouts without `sockets` still sanitize. Socket effects fold into
  `weaponStats` (ruby +1 dmg/+20% crit; topaz CD×0.85 & +5 acc each; sapphire
  → synthetic onHit Cold trigger instance) — signature preserved, return
  shape extended (accuracy/cooldown adjusted, `socketedGems`, `coldOnHit`).
- **Star-pattern preview (Step 6):** while an item is held/dragged, pattern
  squares highlight teal (valid target per `affects`) / purple (in range, not
  valid), blue = gem socket target — distinct from green/red placement
  colours, with a legend line. **Loadouts:** Ctrl+1–3 save / 1–3 revert
  placed+stash via localStorage (`backpack-wars:loadout:N`, sanitized).

### Items (434 defs, ids stable) — `src/game/items.js`
Display names were anime-ised (ids/tags/icons/shapes/prices unchanged, so saved
ghosts stay valid). Weapons carry `damageMin/damageMax`, `accuracy`,
`staminaCost`, `sockets` (real socketing since §8b): `sword` Sakura Blade
1–3/90%/1⚡/1.0s 1×2 blade · `dagger` Shadow Fang 2–3/95%/1/0.6s 1×1 blade ·
`spear` Azure Dragon Spear 4–7/85%/2/1.6s 1×3 piercing (**ranged**) ·
`club` Golem Crusher 6–9/80%/2/1.7s 2×1 heavy/blunt · `bow` Moonlit Artemis
Bow 4–7/90%/2/1.3s 2×1 ranged · `axe` Oni Cleaver 7–11/85%/2/1.9s 2×2
blade/heavy · `greatsword` Crimson Excalibur 10–15/80%/3/2.2s 1×3 blade/heavy (epic).
Supports: `banana` Golden Banana 🍌 food, plus→weapons poison+1/hit ·
`carrot` Sweet Mikan Carrot 🥕 food, self-aura **Regen +1 stack** (heals via
Regen buff, not a direct timer anymore) · `whetstone` Kami Sharpening Stone
plus→weapons +2 dmg · `shield` Aegis Tower Shield 🛡️ 2×2 defence, self-aura
+4 Block/2.5s **and 30% Block-chance** · `ruby` Akuma Ruby 💎 plus→weapons
+1 dmg, +20% crit · `potion` Moonlight Elixir 🧪 self-aura heal 8 at battle
start (overheal→block, see below) · `gemshield` Seirei Gem Aegis 🔮 2×2
gem/defence, plus→weapons +1 dmg AND self-aura +8 Block/3s, **+10% Damage
Reduction, +10% Crit Resist**. Step-3 defs: `pan` Moonlit Frying Pan 🍳
weapon, L-mask 2×2-minus-cell, **+1 dmg per distinct adjacent Food** (generic
`scaling` rule in `weaponStats`) · `wand` 🪄 weapon arcane, onHit +1 Mana ·
`staff` ✨ weapon arcane, onAttack spend 3 Mana → +2/mana bonus ·
`crystal` 💠 support arcane, onTick +1 Mana/3s · `spellbook` 📖 support
arcane plus, +1 Mana per adjacent arcane item/4s · `topaz` 🔶 gem (`gem:true`),
loose +5% acc to adjacent weapons, socketed CD×0.85/+5 acc · `sapphire` 🔷
gem, loose +10% crit, socketed onHit +1 Cold. Recipe results (`recipeOnly`,
not in shop pool): `kusanagi` (sword+whetstone, L-mask, 6–9/95%/1⚡/2🔌,
+10% crit), `fruitplatter` (banana+carrot: poison buff + Regen passive),
`akuma-oni-cleaver` (axe+ruby: 8–12, def `crit:0.25`), `archstaff`
(wand+crystal: spend 4 Mana, +3/mana), `searing-pan` (pan+ruby: food scaling
+ onHit poison 1). Parity expansion (§8e, appended after the original 26 with
ids/order unchanged): 408 more defs (111 weapons with full stat blocks, 297
supports on existing buff/passive/trigger/scaling/gem mechanics), 4 more
recipes (9 total in the Recipe Book): `eggscalibur` (pan+carrot, food
scaling), `pandamonium` (pan+banana), `blood-harvester` (war-scythe+ruby),
`frostbite` (spear+sapphire) — all four results `recipeOnly`. **All 434 defs
now carry an `asset` PNG path** (§8f: 46 Antahonist + 138 CC0-pack icons + 185
licence-verified pack icons landed §8g + 40 fallback-bundle pack icons landed §8j + 25 generated fallbacks); the 10 formerly artless originals and all expansion defs
have real PNGs, and `icon` is only a 1–3 letter monogram label rendered as an
`.icon-mono` badge by App.jsx `ItemIcon` / `isMonogramDef` (`src/index.css`)
if asset rendering ever fails. Zero emoji-range characters remain anywhere in
`src/game/items.js` (verified §8f).

Every def carries `tags[]`, `star` (`plus`|`ring`|`self`), `affects[]`
(target specifiers: type/tag/id/`owner`), and either a `buff` descriptor
(applied to pattern targets) or a `passive` self-aura descriptor.
`targetsForItem()` expands the pattern from every occupied cell, filters by
`affects`, and de-duplicates **per source→target pair** (a 2×2 source touching
a weapon along 2 cells buffs it once). `weaponStats()` is fully data-driven
(no `count("whetstone")` style code in game logic; one `countDef` remains in
App.jsx only to render the "supports placed" label). `resolveSupports()`
turns passives into battle-ready aggregates (`shieldBlock`, `carrotHeal`,
`potionHeal`, intervals, …) plus an `auras[]` list (compat) and generic
totals (`regenStacks`, `totalDamageReduction/CritResist/BlockChance`).
Periodic support effects now run through the trigger engine
(`triggerInstancesForPlaced` → per-instance state in `makeSide`, §8b).

**Potion fix (done):** overheal at battle start converts to block (full HP +
8 block for one potion); logged.

### Battle phase (`src/game/battle.js` + stage UI in App.jsx)
- Symmetrical engine: player and opponent (monster or ghost) use the same
  combatant shape, so ghost battles need no special casing. 0.1s ticks.
- **Damage pipeline per activation (in order):** effective cooldown with
  Heat/Cold modifiers (`base/clamp(1+(heat−cold)·0.02, 0.1, 10)`) → **stamina
  gate** (pool 5, regen 1/s; unpaid cooldown = fizzle, timer resets, logged) →
  **accuracy roll** (`acc + Luck·5 − Blind·5`; miss emits a MISS event, no
  damage/poison) → damage roll uniform in [min,max] + adjacency bonus +
  Empower, crit ×2 (Ruby adjacency) unless defender's **Crit Resist** stops it
  → defender **shield Block-chance** can negate the hit → **Block stacks**
  absorb → **Damage Reduction % last** on the remainder (ceil) → Vampirism
  heal / Spikes return on melee hits. Log lines explain fizzles, misses,
  crit-resist, shield blocks, and DR reductions.
- Combatant state: HP/maxHp, stamina/maxStamina, Block pool, `buffs`
  {empower, heat, luck, regen, spikes, vampirism, mana}, `debuffs` {blind,
  cold, poison}, `status` {damageReduction, critResist, blockChance},
  per-player `fatigue` counter. Sources today: Carrot→Regen stacks (heals
  1/stack/2s in the regen tick), Shield→Block grants + blockChance, Gem
  Aegis→Block grants + DR/critResist, Banana adjacency→poison on hit.
  Empower/Heat/Luck/Spikes/Vampirism/Blind/Cold are fully wired
  (pipeline + plates); Mana and Cold now have item sources via the trigger
  engine (Wand/Crystal/Spellbook/Staff, socketed Sapphire). **Trigger engine
  (Step 2, §8b):** per-item instances (uid-keyed, `side.triggers`) with
  `chance` + per-instance ICD (`readyAt`); firing points onAttack (post-stamina)
  → accuracy → onCrit (post-resist) → Block-chance → damage → onHit; onHeal on
  actual heals; onEat on Food-effect firings (banana/platter poison, food
  Regen tick — also +1 Fullness/+1 Block, cap 20); onPoisonTick on the
  poisoned combatant; onBattleStart (potion); onTick schedules (shield/gem
  Block, crystal/spellbook Mana). Every proc logs
  `✨ <item> procs (<trigger>): <effect>`.
- **Poison now follows the real-game rule:** `debuffs.poison` stacks deal
  1/stack **every 2s and never decay**, bypassing Block/DR.
- **Fatigue:** from 17s elapsed ("🌙 Nightfall", stage darkens) each side's
  own counter grows `+⌊counter/10⌋+1` per second (⌊/5⌋ after 60s) dealing
  direct damage. The old 30s timeout is gone; death ends battles, with a
  90s HP%-tiebreak safety cap.
- **Battle stage UI** (full-width replacement of the prep UI while fighting,
  modelled on the reference screenshot with original CSS/emoji art):
  Portal Twilight arena (portal-glow "sun" — rift-cyan core, sakura/aurora
  rim — over an indigo→violet→teal sky, hill silhouettes `#241743`/`#17102E`
  with a star-cream crest highlight, night overlay tinted toward `#0D0820`
  from 17s), both backpacks
  facing at top, characters bottom corners (bobbing, flinch on recent
  damage, weapon icons in hand), top-center progress bar + pause + speed
  x1/x2/x4, center stat plates (name ribbon, Health bar, **real Stamina
  bar**, Block shown as **Guard** numeric, Buffs/Debuffs rows incl. fatigue),
  battle log strip below.
- **Attack visuals:** each weapon trigger emits an attack event carrying
  `effectKind`/`effectElement` (from `effectForWeapon` in `src/game/effects.js`,
  keyed on weapon id/name/tags/ranged/poison/cold); the overlay flies the
  weapon icon (melee) or an animated sprite projectile (fire/arcane/ice/
  lightning-themed ranged) from its exact item cell (measured via
  board/character refs) with a Three.js particle trail streaming from the
  projectile head (element colour from `TRAIL_COLORS` in effects.js,
  perpendicular jitter, 300-500ms drift/shrink/fade scaled by battle speed,
  impact burst larger/brighter on crit, blue-grey on blocked, faint grey on
  miss; `TrailRenderer.jsx`, pooled 1500-particle additive points canvas at
  z-36 under the z-40 projectiles, ortho camera mapped from the stage
  percentages, rAF stopped when idle) into the opposing
  character, then plays a sprite impact burst at the defender (crit =
  bigger themed crit-burst sheet, blocked = shield ring, miss = faded whiff
  slash; small HIT/CRIT/BLOCKED/MISS label kept under the burst) and the
  damage floater appears on impact. Animation duration scales inversely with
  battle speed (shared `travelMsForSpeed` helper in effects.js, used by both
  the CSS flight and the particle spawn window); paused/over clears the
  overlay (and unmounts the WebGL layer); `prefers-reduced-motion`
  falls back to plain text impacts, and WebGL failure falls back to the
  per-attack SVG dashed line. Monsters attack from their character
  (no backpack).
- Pause actually freezes ticking; speed multiplies sub-steps per tick.

### Opponents & ghosts (`src/game/ghosts.js`)
- Opponent modes: 🐉 random Monster (HP/damage scale with round,
  `makeMonster`) or 👻 random ghost build (Supabase row if configured, else
  seeded builds + your locally saved ghosts; validated via `sanitizeLayout`).
- **Tiered enemy roster (§8d, expanded §8n):** `makeMonster(round)` picks
  from the current + previous tier band of `MONSTER_ROSTER` (85 entries:
  17 original + 68 variants/new types at the SAME minRound tiers, r1 slimes
  … r19 ancient-dragon/djinn); rounds divisible by 10 are Demon Lord boss
  rounds (stronger each cycle). Variants carry small `hpMult` (0.95–1.1) /
  `dmgBonus` (0/+1) flavour inside tier bands and an `archetype` family label.
  Enemies render via `EnemyAvatar`: licensed PNG when `asset` exists
  (`public/assets/enemies/`, every roster enemy now has one; pixel-art
  sprites via the `pixelArt` flag render pixelated), plain-text monogram
  badge otherwise — no emoji enemy icons anywhere. Ghosts use the spectre
  sprite (`ghost.png`, CC-BY) with monogram "GH".
- "Save ghost" publishes name + round + rating (1000 + 15·wins) + layout JSON.
  Local: localStorage `backpack-wars:ghosts:v1` (max 20) + owner uuid in
  `backpack-wars:owner-id:v1`. Match results likewise to localStorage and,
  when configured, Supabase `matches`.
- Supabase (all optional): `.env.local` with `VITE_SUPABASE_URL` +
  `VITE_SUPABASE_ANON_KEY`; run `supabase/schema.sql` once (tables `builds`
  {owner_id text, owner_name, round, rating, layout jsonb, wins, losses} and
  `matches` {..., result win|loss}, RLS enabled with **demo permissive
  policies** — tighten to `auth.uid()` before any real launch). Free tier
  (verified Dec 2026): 500 MB DB, 50k MAU, 2 active projects, projects pause
  after ~1 week inactivity (resumable). Header shows Online/Offline state.
  Without keys everything still works offline.

## 5. Research: how the real Backpack Battles works (wiki crawl, Dec 2026)

Crawled https://backpackbattles.wiki.gg/ (961 pages incl. demo/translation
duplicates): Game Mechanics, Items/Bag index, Characters, Subclass, Stamina,
Cooldown, Accuracy, Critical Hits, Status Effects, Block, Empower, Heat,
Luck, Mana, Regeneration, Spikes, Vampirism, Blind, Cold, Poison, Fatigue,
Heal, Shield, Interactions FAQ, and sample items (Banana, Katana, Pan, Ruby,
Wooden Sword, Ranger, Mage). Key facts agents should design against:

- **Loop/economy:** start 13 gold / 25 HP; per-round gold varies by round
  (13,13,15,10,11,11,12,22@r8,…) and starting HP scales 25→350 by round 18.
  Shop: 5 slots, reroll 1g×4 then 2g, **reserve/lock** with right-click,
  10% sale items (50% off rounded up = sell value), rarity odds per round
  (Common 90%→20%; Epic from r2, Legendary r4, Godly r6; all 20% by r12).
  No prep timers. Async battles vs real players' builds; ranked per character:
  Bronze→Silver→Gold→Platinum→Diamond→Master→Grandmaster→Grandma.
- **Gold/shop economy research (2026-12-16, wiki.gg raw pages Game_Mechanics,
  Gold, Piggybank, Lucky_Piggy, Bunch_of_Coins, Box_of_Riches, Piggy_of_Riches,
  Customer_Card, Bag_of_Giving, Lil_Chestnut, Investment_Opportunity):**
  Start 13g/25 HP (HP table NOT adopted here). Gold received on entering the
  shop by round 1–18: 13,13,15,10,11,11,12,22(r8 subclass window, incl +10),
  13,18,14,14,15,15,16,16,16,16 — identical on both wiki pages. Neither page
  documents any win/loss, streak, lives or interest term: income is
  round-only (the r4=10/r9=13 dips are the table as published; our clamp
  beyond r18 is the last value 16). Unspent gold carries over (stated on the
  demo Game_Mechanics page; consistent with "received on entering the shop"),
  and there is **no interest**. Shop: 5 slots in the wiki (we keep 3 by user
  direction); reroll 1g four times per round then 2g for the remainder of
  that round (reset scope: per round); right-click locks an item "Reserved",
  preventing reroll manually **or at next-round shop entry** (we expose a
  left-click Reserve/Locked toggle button instead of relying on right-click;
  buying a reserved item consumes it as normal, so its reserve clears);
  10% base chance per item of a 50% Sale, **rounding up**, and that sale
  price is also its sell value — every item sells for half its gold value
  rounded up (exception: Cog sells for 0 and fuses backpack items), so
  e.g. a 5g item is on sale for 3g and resells for 3g, a 9g item for 5g/5g.
  "Shop entered" gold/gem effects require the item in the backpack (inside
  inventory), never storage: Piggybank (3g, common) pays +1g per shop entry;
  Lucky Piggy pays +1g too (plus Luck/chance effects we do not model);
  Piggy of Riches (recipe: Piggybank+Box of Riches+Twine) generates 2 chipped
  gemstones per shop entry; Box of Riches (5g, rare) generates 1 low-quality
  gemstone and unlocks gemstones in the shop; Bunch of Coins (from smashing
  Piggybank with Hammer) does nothing but flat-sells for 5g; Customer Card
  (4g, rare) on shop refresh upgrades 1 item's rarity by one level + 10%
  Trade-offer chance (Platinum: higher trade chance/treasure); Bag of Giving
  spends **all** your gold on shop entry to generate items (+6 backpack slots,
  all-class shop); Lil Chestnut (pet) raises trigger speed 1% per gold the
  star items are worth + 40% Trade chance. Implemented subset (existing defs
  adapted, 434 kept): Piggybank + Lucky Piggy (`economy.shopEnteredGold:1`),
  Box/Piggy of Riches (`shopEnteredGems` 1/2 → random ruby/topaz/sapphire to
  stash), Bunch of Coins (`sellValue:5`, price 9 so no buy/sell arbitrage),
  Customer Card (`economy.firstBuyFree` adaptation = first purchase per round
  free while placed; wiki rarity-up/trade deferred — no trade system).
  Deferred: Bag of Giving (needs spend-all generation + bag slots + all-class
  pools), Platinum Customer Card / Lil Chestnut gold-scaling (need trade/
  treasure systems), Piggy of Riches max-HP-per-gem and Piggybank
  max-HP-per-battle-start-item (max-HP is fixed here, HP scaling untouched).
- **Inventory:** 63 tiles total, ~12–14 unlocked at start. **Bags are items
  placed on the grid that contain slots** (Leather Bag +4 slots; Fanny Pack
  +2 and inside-items trigger 10% faster; Ranger Bag gives crit inside; …).
  Items have irregular (non-rectangular) footprints. Storage items are inert.
  Loadout savestates: `Ctrl+1` save / `1` restore.
- **Star/diamond (⭐/💎):** effects keyed to neighbouring items (Pan +1 dmg
  per adjacent ⭐Food). One neighbour fills only one ⭐ and one 💎 of a given
  item — **per-item dedup**, which our `targetsForItem` already mirrors.
  💎 = second such effect on the same item.
- **Weapon stat block:** damage **range**, cooldown, **accuracy %**, **stamina
  cost**, **sockets**. Examples — Wooden Sword 1–3 dmg/1.4s/90%/1 stam/1 sock;
  Katana 8–10/1.5s/90%/1.3/3 socks; Pan 5–6/2.2s/85%/2/1.
- **Stamina:** pool 5, regen 1/s; at cooldown end the item tries to pay — if
  it can't, **no attack and cooldown restarts**. Shields often *remove* stamina.
- **Accuracy:** attacks roll hit chance (Luck +5%/stack, Blind −5%/stack);
  *On attack* fires on stamina-paid attempts, *On hit* only on success,
  *On attacked* (shields) only when a hit lands — and for shields only when
  the block actually triggers. Trigger/activation are used interchangeably
  except shop-enter effects.
- **Cooldown formula:** modifiers additive, cap ±1000%; faster divides
  (`CD/(100%+Faster−Slower)`), slower multiplies (`CD×(100%+Slower−Faster)`);
  stun pauses all cooldowns. One-time items don't reset.
- **Crit:** ×2, base chance 0% from everywhere (items/classes only), cap 100%.
- **Buffs (stacks):** Empower +1 weapon dmg · Heat 2% faster · Luck +5% acc ·
  Mana (resource) · Regeneration 1 HP/stack/2s · Spikes 1 dmg/stack when hit
  by melee (cap 100% of that damage) · Vampirism heal 1/stack on melee hit
  (cap 100% of damage dealt) · Block absorbs 1/stack (some sources bypass).
- **Debuffs:** Blind −5% acc · Cold 2% slower · **Poison 1/stack every 2s,
  no decay**.
- **Fatigue:** at 17s ("nightfall") both players take escalating fatigue
  (starts 1; each tick +⌊prev/10⌋+1, after 60s ⌊prev/5⌋+1) with **per-player
  counters** that item sources (Mr. Struggles…) also raise first.
- **Defense is NOT a stat.** It is layered: Block stacks → shield-item chance
  to negate melee hits (30% base; some ranged/effect; Luck raises it) →
  **Damage Reduction % applies last** (100% = immune) → crit resistance %
  and resist/dodge stacks → debuff Reflect (before) Resist chance → Resist
  stacks → Stun Resistance %, timed Invulnerability, Nullify (prevents buffs),
  Reflect/Resist percent chances. "Armor" is an item type granting mixes.
- **Heal formula:** `amount × (100% + Amplify − Reduce)`, floored at 0;
  applies to Vampirism/lifesteal too. Max-HP gains last only that round and
  do not count as healing.
- **Recipes:** components fuse in-backpack; green-text component is a
  catalyst (not consumed). Katana = Ripsaw Blade + Whetstone (11g, on-hit
  steals damage/buffs); Banana→Strong Heroic Potion; Pan→Shovel/Pandamonium/
  Eggscalibur. Identifying gems combine upward through 5 rarities.
- **Sockets:** gem effect depends on placement mode — Ruby slotted in weapon
  = on-hit lifesteal %, in armor/other = +healing %, loose in backpack =
  periodic effect damage with 150% lifesteal.
- **Classes (7):** Ranger (crit/Luck), Reaper, Pyromancer, Berserker, Mage
  (mana/books/staves), Adventurer, Engineer. Same gold/HP; differ by starting
  unique bag choice (+Leather Bag +2 starters), class-exclusive items/badges,
  and a **round-8 subclass pick (1 of 5, 10g)** that renames the class and
  reshapes the shop (e.g. Ranger→Grove Keeper via Mega Clover).
- **Status effects proper (global, vs local ⭐):** crit resist %/stacks,
  guaranteed crits/dodges, damage dealt/taken %, heal amp/reduction,
  unhealing %, stamina-regen +/−, stun resistance, max-HP-gain amp/reduction.

## 6. Ours vs. the real game (known gaps, by design or not-yet-built)

| Area | Real game | Ours today |
|---|---|---|
| Backpack | 63 tiles, irregular shapes, bags-as-containers | 9×7 (63-tile) board with real bag containers landed 2026-12-16: start with 4×3 Starter Backpack (12 tiles), buy bags to expand, moving/rotating a bag carries items inside, per-bag `bagEffect` applies to items inside, legacy bagless ghosts still sanitize |
| Weapon stats | range + accuracy + stamina + sockets | ✅ range/accuracy/stamina/real socketing landed §8+§8b |
| Crit | 0% base, external sources, cap 100% | Ruby adjacency/socket +20%, def crit (Kusanagi/Cleaver), loose Sapphire +10% (cap 60%) + Crit Resist layer (Gem Aegis) |
| Poison | 1/stack/2s, no decay | ✅ aligned (2s, no decay, bypasses Block/DR) |
| Defense | block stacks + shield chance + DR% last + resists | Block stacks + shield Block-chance + DR%/CritResist + Fullness→Block + Reflect/Resist/Dodge stacks + Stun/Stun Resist + Invulnerability + Nullify + Heal Amp/Reduce/Unhealing all landed 2026-12-16 |
| Buffs/debuffs | full stack system | Full stack pipeline + rich item sources across ~38 items (Empower, Heat, Luck, Regen, Spikes, Vampirism, Mana, Fullness, Reflect, Resist, Dodge, Blind, Cold, Poison, Stun, Invulnerability, Nullify, Unhealing, Heal Amp) + slot-aware gem effects (Weapon / Armor / Loose) across all 34 gems (25 tiered + 9 special) and armor/shield socketing |
| Economy | per-round gold/HP tables, reserve, sales | round-only gold table, 5 shop slots, HP growing by round (25→350 across r1–r18), carry-over, progressive reroll, reserve/lock, 10% sales + ceil-half sell, per-round rarity odds (Common 90%→20%, Epic r2, Legendary r4, Godly r6), Legendary/Godly tiers, Customer Card / Platinum Customer Card rarity upgrades, and Truck-kun Trade Offers (with Scale & Li'l Chestnut) all landed |
| Recipes/sockets/classes | central systems | ✅ recipes (9, `RECIPES` + pure helpers + book UI) and real socketing landed §8b, +4 expansion recipes §8e; classes/bags not built |
| Enemies/art | monster roster + sprites | ✅ tiered Slime→Demon Lord roster + boss rounds + 15 licensed PNGs landed §8d; wild-boar sprite landed §8j (Pixel Farm Animals, reodesuxz); roster expanded 17→85 entries with 70 new licence-verified variant/new-type sprites §8n (TrulyMalicious Set #2 CC-BY + Pixemith CC0 + Malvasol commercial), orc-brute/oni gaps filled — no monogram-only enemies remain. ✅ Item art complete §8f: all 434 defs have a PNG `asset` (46 Antahonist + 138 CC0 + 185 licence-verified pack icons §8g + 40 fallback-bundle pack icons §8j + 25 generated), zero emoji icons |
| Item count | 459 type-listings / 434 unique grid items (researched 2026-12-15, §8e; 58 skills + classes excluded as separate systems) | ✅ 434 live defs in `src/game/items.js` (26 original + 408 expansion merged §8e; staged file deleted); shop is tier-first weighted so the big pool does not flood commons (§8e) |

## 7. Work history (what was actually done, in order)

1. **Folder + vanilla prototype** in `E:\backpack-wars`: pure-JS shop →
   6×4 placement → adjacency synergies (banana poison, whetstone, shields,
   carrot heal) → auto-battle vs scaling monsters. Rust/WASM evaluated and
   deferred (see §2). Vanilla kept in `legacy-vanilla/`.
2. **Framework migration:** vanilla → **React + Vite + Tailwind** (chosen for
   DOM grid UI). Vanilla preserved under `legacy-vanilla/`, not deleted.
3. **Async ghost multiplayer + Supabase data layer** (chosen over live 1v1 —
   ghosts need only DB+auth, no realtime server; Supabase free Postgres over
   Firebase (document-read costs) and Cloudflare (steeper custom server)).
   Offline fallback always works. Schema/policies in `supabase/schema.sql`.
4. **Battle-stage UI** matching the reference screenshot's layout (original
   CSS/emoji): facing backpacks, corner characters, center stat plates,
   pause/speed/progress controls, flying weapon projectiles from the exact
   attacking item cell → slash impact → damage number on arrival.
5. **REFRAME Step 1** (agent `ses_d85f1048…`, independently re-verified with
   build + 8 headless checks): tags/star/affects on all defs, data-driven
   `weaponStats()`/`targetsForItem()` with per-pair dedup, `resolveSupports()`
   self-auras, Potion overheal→block fix, tags shown on cards. No hardcoded
   synergy counting remains in game logic.
6. **Pointer drag-and-drop** for items (ghost follows cursor, live
   green/red preview, drop-invalid returns to origin; click-to-place kept).
   Verified by build + dev-server 200; no automated browser drag test exists.
7. **Wiki crawl** (gameplay + all stats) — findings in §5. No code changes
   from the crawl itself; it feeds §8/§9.
8. **Reframe teaching** (`@reframe` skill): expert vocabulary (proc grammar,
   resource gating, adjacency synergy, ICD, accuracy roll, damage pipeline,
   buff stacks, fatigue clock, socketing, recipe fusion, archetype/subclass,
   async auto-battler) with verified citations, mapped to our files.

## 8n. ✅ Landed 2026-12-16: monster-pack enemy roster expansion (85 entries, per-archetype variants)

Subagent session integrating `monsters-packs.zip` (18,587,467 bytes) into the
enemy roster. Verified in-session: licence gate read in-zip for all three
nested packs (verdicts + per-file mapping appended to
`public/assets/enemies/README-license.txt`, Packs 1–3 preserved unchanged);
`npm.cmd run build` ✓; 19-check headless Node suite ✓ all PASS (deleted
after run) — roster 17 → 85 entries with unique ids, every entry has
name/monogram/attack with zero emoji-range characters, every roster asset
exists, every one of the 86 enemy PNGs is licence-mapped, `makeMonster(1)`
x200 yields 7 distinct enemies/assets, `makeMonster(17)` never slime-tier,
rounds 10/20/30 always Demon Lord, 434 item defs untouched, sanitizeLayout
ok, seeded makeMonster determinism holds; dev server on 5173 untouched (no
EBUSY restart; HTTP 200 for 7 sampled new enemy PNGs + items.js). Concurrent
§8m rename agent worked items.js names only; roster edits stayed targeted.

- **Licence verdicts (all read in-zip):** TrulyMalicious Cute Monster Set #2 —
  **CC-BY 4.0** SHIP (credit TrulyMalicious required, recorded in the licence
  file and README.md; fairy.png audited but unused — reads as an ally).
  Pixemith Free Monster Pack — **CC0 1.0** SHIP (credit optional). Malvasol
  Pixel Monster RPG Asset Pack Lite — commercial + modify, credit optional,
  no standalone redistribution SHIP (backgrounds audited, unused).
- **Roster 17 → 85** (`MONSTER_ROSTER`, all `minRound` values unchanged so
  pool semantics are identical): variants at every existing tier — slimes 2→7
  (+fire/nature/thunder/frost/slime-king), bats 1→3, mushrooms 1→3, goblins
  1→7 (swordfighter + Malvasol mint/pale/rose/dusk + Pixemith rogue), undead
  (frost/toxic skeletons, zombie, mummy), spiders 1→3 (+cave-spider, scorpion),
  beetles x2, mimics x2, wolves 1→5 (Malvasol ember/azure/crimson/venom),
  knights 1→5 (Malvasol azure/gold/jade/void), serpents x4 (Malvasol),
  oni 1→4 (Malvasol jade/violet/umber + base), spirits (will-o-wisp, frost/
  arcane phantoms), eyes x2, snakes x2. Genuinely new types: jellyfish, giant
  wasp, cave rat, sewer rat, horned rabbit, basilisk, harpy, minos, gargoyle,
  stone golem, tengu, reaper, imp, fire wisp, gorgon, lich, cultist,
  cockatrice, salamander, djinn. Gap fills: orc-brute (Pixemith ogre) and oni
  (Malvasol S001_077) now have sprites — no monogram-only enemies remain.
- **Mechanics:** unique enemyId per variant (no `variant` field needed);
  entry `archetype` groups families; optional `hpMult` (0.95–1.1) / `dmgBonus`
  (0/+1 in practice) applied in `makeMonster` inside existing tier bands;
  poison extended thematically (wasp, scorpion, cave-spider, toxic snake).
  Boss rounds still always Demon Lord; no demon-lord off-cycle; no slimes
  at r17+. Combatant shape compatible (plus additive `pixelArt`/`archetype`).
- **Assets:** 70 new PNGs in `public/assets/enemies/` (86 total, all existing
  16 intact): TrulyMalicious trimmed/max-256 Lanczos (painted), Pixemith idle
  frame 0 cells (0,0) trimmed + NEAREST x8/x4, Malvasol x1 trimmed + NEAREST
  x2 — all ≤256px. `EnemyAvatar` renders `pixelArt` combatants with
  `image-rendering: pixelated` (painted sprites unchanged).

## 8. ✅ Landed 2026-12-15: stats foundation + anime naming

Agent session `ses_d85e86e6dffeEpn2GmSUOQ0DEY` implemented the **stats
foundation** requested as "do most of this, anime-style naming" (independently
re-verified in-session: `npm.cmd run build` ✓ plus a 7-check headless test —
ids stable, ranges/acc/stamina fields, sword 3–5+poison synergy, stamina
fizzle, accuracy-0 always-miss, poison 2s/no-decay, fatigue at 17s — all PASS;
see changelog §11):

- Weapon fields: `damageMin/Max`, `accuracy`, `staminaCost`, `sockets`
  (display); BPB-like values per weapon (see §5 examples).
- Anime **display** renames only (ids untouched), e.g. Wooden Sword→Sakura
  Blade, Dagger→Shadow Fang, Spear→Azure Dragon Spear, War Hammer→Golem
  Crusher, Hunter Bow→Moonlit Artemis Bow, Battle Axe→Oni Cleaver,
  Greatsword→Crimson Excalibur, Banana→Golden Banana, Carrot→Sweet Mikan
  Carrot, Whetstone→Kami Sharpening Stone, Tower Shield→Aegis Tower Shield,
  Ruby→Akuma Ruby, Healing Potion→Moonlight Elixir, Gem Aegis→Seirei Gem Aegis.
- Combatant `stamina` pool (5, regen 1/s) with fizzle-on-unpaid-cooldown;
  accuracy rolls (miss = visual event, no damage/poison); crit resist;
  shield block-chance (30%/shield); Damage Reduction % (Gem Aegis passive);
  buff/debuff stack containers (Carrot→Regen stacks replacing its heal timer);
  poison changed to BPB rule (1/stack/2s, no decay); fatigue from 17s
  replacing the 30s timeout (+night overlay); real Stamina bar on plates
  (Block relabelled Guard); README rules update.
- Explicitly out of that slice: recipes, classes, bags, real socket placement,
  full trigger engine (REFRAME Step 2 remains next).

**Status:** landed and verified (build + independent headless checks above;
the agent's own 47-check suite also passed before deletion). §6 rows for
weapon stats / poison / defense / buffs reflect this landing. (Sockets were
display-only at this landing; real socketing landed in §8b.)

## 8m. Landed 2026-12-16: remaining-item anime renames (weapons + selected supports)

Subagent session, verified in-session: `npm.cmd run build` passes; a 26-check
headless Node suite passed (deleted after run) — 434 defs, id list unchanged
vs the pre-edit snapshot, core-12 names intact, all 125 weapon names unique
(and no duplicate display names anywhere in the roster), zero codepoints
above U+1F000 in `src/game/items.js`, 8 sampled renamed defs resolve by id
with their new names, and `sanitizeLayout` accepts a sample layout. Display
`name` fields only: ids/tags/mechanics/assets/prices/shapes untouched, and
the concurrent monster-roster sections (`MONSTER_ROSTER`/`makeMonster`) were
not edited (targeted per-def name edits, file re-read before each).
`src/App.jsx` needed no changes (no hardcoded old item names; synergy lines
are built from def names). `README.md` recipe-result and weapon-name lists
refreshed. Every new name+series below was verified by web search before use
(One Piece meito lists, Bleach zanpakuto/Quincy lists, Naruto Seven Swordsmen,
Pokemon species/item lists, Sailor Moon, Inuyasha, Madoka Magica, Gintama,
Jujutsu Kaisen, Fairy Tail, Nanoha, Yu-Gi-Oh, Fate, Dragon Ball, Danganronpa,
Re:Zero-slime isekai (Tensura), Dragon Quest). 45 renames total (21 weapons,
24 supports). The core 12 names are unchanged (Wado Ichimonji, Rule Breaker,
Gae Bolg, Mjolnir, Agni Gandiva, Dragonslayer, Excalibur, Fuin no Tsue, Ruyi
Jingu Bang, Muramasa, Sandai Kitetsu, Ryujin Jakka — exact strings as before).

Weapon renames (def id, old name, new name, series/source):

| Def id | Old name | New name | Series / origin |
|---|---|---|---|
| busted-blade | Busted Blade | Toyako Bokuto | Gintama (Gintoki's often-broken wooden sword) |
| daggerang | Daggerang | Kiba | Naruto (lightning twin fang swords, Seven Swordsmen) |
| stuff-throwinator | Stuff-Throwinator | Shibuki | Naruto (blastsword with explosive tags) |
| cupcake-staff | Cupcake Staff | Moon Stick | Sailor Moon |
| jynx-staff | Jynx Staff | Cutie Moon Rod | Sailor Moon |
| phoenix | Phoenix | Ho-Oh | Pokemon (phoenix-like legendary) |
| thunder-drake | Thunder Drake | Raikou | Pokemon (electric legendary beast) |
| water-elemental | Water Elemental | Suicune | Pokemon (water legendary beast) |
| stone-golem | Stone Golem | Golem | Pokemon |
| squirrel-archer | Squirrel Archer | Emolga | Pokemon (flying squirrel) |
| dancing-dragon | Dancing Dragon | Shenron | Dragon Ball (wish dragon) |
| shell-totem | Shell Totem | Omanyte | Pokemon (spiral-shell fossil) |
| staff-of-unhealing | Staff of Unhealing | Playful Cloud | Jujutsu Kaisen (three-section staff cursed tool) |
| artifact-stone-death | Artifact Stone: Death | Soul Gem | Puella Magi Madoka Magica |
| automanaton | Automanaton | Doraemon | Doraemon (robot cat companion) |
| cupdrake | Cupdrake | Latias | Pokemon (eon dragon) |
| pandamonium | Pandamonium | Monokuma | Danganronpa (robotic bear) |
| bloodthorne | Thornblood Bow | Heilig Pfeil | Bleach (Quincy spirit arrows/bow) |
| poison-spear | Venomspike Spear | Shinso | Bleach (Gin's poison god-spear zanpakuto) |
| tusk-piercer | Boarfang Piercer | Tessaiga | Inuyasha (fang-forged sword) |
| tusk-poker | Boarfang Poker | Tenseiga | Inuyasha (fang-forged sword) |

Support renames (def id, old name, new name, series/source):

| Def id | Old name | New name | Series / origin |
|---|---|---|---|
| blueberries | Blueberries | Oran Berry | Pokemon (healing berry) |
| cupcake | Cupcake | Poffin | Pokemon (baked food item) |
| strong-mana-potion | Strong Mana Potion | Max Potion | Pokemon (full-heal potion; strongest heal def) |
| rainbow-potion | Rainbow Potion | Hyper Potion | Pokemon (strong heal potion) |
| heroic-potion | Heroic Potion | Super Potion | Pokemon (mid heal potion) |
| encyclopspedia-of-darkness | Encyclopspedia of Darkness | Book of Darkness | Magical Girl Lyrical Nanoha (dark tome) |
| spell-scroll-blessing-of-purity | Spell Scroll: Blessing of Purity | Moon Healing Escalation | Sailor Moon (purification spell) |
| spell-scroll-frostbolt | Spell Scroll: Frostbolt | Ice-Make: Lance | Fairy Tail (Gray's ice spell) |
| hero-shield | Hero Shield | Rho Aias | Fate/stay night (strongest shield Noble Phantasm) |
| white-eyes-blue-dragon | White-Eyes Blue Dragon | Blue-Eyes White Dragon | Yu-Gi-Oh! (correct card name) |
| bag-of-giving | Bag of Giving | Doraemon Pocket | Doraemon (pocket that produces items) |
| crow | Crow | Murkrow | Pokemon (crow) |
| turtle | Turtle | Squirtle | Pokemon (turtle) |
| toad | Toad | Gamabunta | Naruto (chief toad summon) |
| squirrel | Squirrel | Pachirisu | Pokemon (EleSquirrel) |
| rat | Rat | Rattata | Pokemon (rat) |
| cat-spirit-companion | Cat Spirit Companion | Meowth | Pokemon (cat) |
| owl-spirit-companion | Owl Spirit Companion | Hoothoot | Pokemon (owl) |
| snake | Snake | Ekans | Pokemon (snake) |
| sloth | Sloth | Slaking | Pokemon (sloth) |
| snowmaster | Snowmaster | Abomasnow | Pokemon (snow/ice tree) |
| goobert | Goobert | Rimuru Tempest | That Time I Got Reincarnated as a Slime (slime protagonist) |
| king-goobert | King Goobert | King Slime | Dragon Quest (king slime monster) |
| chtulhu | Chtulhu | Cthulhu | spelled-correct name of the Lovecraft entity (anime adaptations) |

Weapons kept with reason (re-evaluated; kept-name is the best honest option):
pan (Moonlit Frying Pan) and searing-pan (Searing Pan) — invented food-weapon
names; the only verified anime frying-pan weapon found (Carmen's pan in One
Piece) is itself unnamed, so no genuine named equivalent fits the pan form.
eggscalibur (Eggscalibur) — invented egg pun tied to its recipe identity; no
genuine named egg weapon fits. fortuna-s-hope (Fortuna's Hope) — invented
luck/arcane staff; no verified named luck staff fits the form. pop (Pop) —
invented generic creature name; no verified appearance-anchored named
creature matches the pet's art. thor-s-hammer (Thor's Hammer) — already
iconic mythic, kept exactly and distinct from core Mjolnir. Previous-pass
invented weapon names also kept (no genuine named equivalent fits the form):
broom (Witch's Broom), burning-torch (Pyrebrand Torch), magic-torch
(Firebrand Torch), torch (Ember Torch), pumpkin (Jack-o'-Lantern),
critwood-staff (Critwood Heartstaff), crossbow (Saint's Arbalest),
serpent-staff (Uroboros Staff), shovel (Gravedigger's Shovel),
sling (Sling of David, biblical), stone (Lonely Boulder),
thorn-whip (Briarlash Whip), thornbloom (Thornbloom Scepter),
wrench (Torque Wrench), blowgun (Cherrywood Fukiya — fukiya is the generic
term for the form, no specific named anime blowgun found).

Supports kept with reason (categories): already anime-flavoured names from
earlier passes kept as-is (Golden Banana, Sweet Mikan Carrot, Kami
Sharpening Stone, Aegis Tower Shield, Akuma Ruby, Raiden Topaz, Frost
Sapphire, Moonlight Elixir, Seirei Gem Aegis, Seirei Spellbook, Frieren's
Guide to Ice). Remaining generic supports were kept where no genuine named
anime equivalent fits the form/function honestly: mineral/gem generic names
(Amethyst, Emerald, coal/crystal variants — anime series rarely name
individual mineral gems); zodiac animal runes (no verified named anime rune
per animal); descriptive armour/shield/helmet/boot/glove names (anime gear
names are character-bound suits, not transferable form names, beyond the
Rho Aias shield above); chess-piece set (names are the chess pieces
themselves); strength-variant potion/flask names beyond the three Pokemon
tier potions assigned (per-variant anime equivalents would be invented);
BPB bag/purse variants beyond Bag of Giving (no distinct anime container per
variant); generic pet variants (coloured gooberts/slimes beyond the two
renamed, puppies, gem eggs, collars, mob variants — no distinct named anime
creature per colour/variant); tool/cube/misc supports (wrench/gear/cube/
battery-class objects have no named anime equivalents that fit).

Status refresh: of the 125 weapons, 111 now carry genuine named anime/manga
weapons (90 from §8f + 21 here) plus the 12 core; the rest keep invented or
descriptive names with the reasons above. Support renames are selective by
design (see kept-with-reason), not exhaustive.

## 8l. PAUSED 2026-12-16: live 1v1 rooms — see `LIVE_1V1_PLAN.md`

User paused live 1v1 ("dont do the 1v1 for now"); the implementing agent was
cancelled. **Full plan, format, protocol, milestones, and acceptance criteria
live in `LIVE_1V1_PLAN.md` — resume from there.** Staged on disk: seeded RNG
(`src/game/rng.js` + battle plumbing, solo behaviour unchanged, build green)
and the pure protocol module `src/game/liveMatch.js` (**unverified** — agent
was cancelled before its test report). Transport (`liveTransport.js`), room
UI, and App integration were not built. Solo/ghost play is unaffected.

## 8b. ✅ Landed 2026-12-15: REFRAME steps 2–6 (triggers, primitives, recipes, readability, assets)

Subagent session implementing REFRAME §7 steps 2–6 + §9 quick win (loadout
savestates), verified in-session: `npm.cmd run build` ✓ after each step and
a 51-check headless suite ✓ (trigger fire/ICD, onHit-not-on-miss, wand/staff
mana, crystal/spellbook ticks, fullness via banana+carrot, pan distinct-food
scaling, socketed ruby/topaz/sapphire stats, sanitizeLayout socket
round-trip + rejections, L-mask collision/rotation, recipe helpers incl.
catalyst-not-consumed and input immutability, old-rect sanitization, prior
fizzle/accuracy/poison-no-decay/fatigue checks; suite deleted after run):

- **Step 2 trigger engine** (`battle.js`): generic dispatcher over per-item
  instances from `triggerInstancesForPlaced()` (items.js); chance + ICD on
  every non-tick proc; provenance logs `✨ <item> procs (<trigger>): <effect>`;
  pipeline order from §8 preserved, triggers fire at the §4 points listed
  there. Legacy hand-built combatant defs (no `triggers`) synthesize
  equivalent instances from aggregate supports.
- **Step 3 primitives:** Mana (wand/staff/crystal/spellbook; numbers
  justified in items.js comments), Fullness (cap 20, +1 Block per stack,
  README-documented), real socketing (ruby/topaz/sapphire dual-mode, chips
  UI, sanitized), L/T masks (`maskOf`; Pan/Kusanagi/Searing Pan bent;
  drag ghost + placement preview mask-aware).
- **Step 4 recipes:** `RECIPES` (5) + pure `canMerge`/`applyRecipe` helpers
  (components consumed stash-first then placed, socketed gems of consumed
  placed items return to stash, result → stash, catalysts kept) + Recipe
  Book UI with owned checkmarks. Recipe results are `recipeOnly` (excluded
  from `randomShopDef` pool); component shop weights unchanged.
- **Step 6 readability:** star-pattern preview while holding (teal/purple
  + legend, blue socket target), provenance logs, ICDs everywhere,
  README rules rewritten.
- **Step 5 assets — LANDED:** 16 PNGs from **48 Chibi Weapons & Armor Icons
  by Antahonist** (itch.io), licence verified from the pack's own
  `LICENSE.txt` (unlimited personal+commercial use, ship inside a compiled
  game/app, modify/crop, **no attribution required**; must not resell/
  redistribute the asset files themselves or put them in another pack).
  Downloaded 2026-12-15 via itch's free-download flow
  (`POST /download_url` → download page → `POST /file/{uploadId}` → signed
  CDN URL; zip 13,097,531 bytes), 128px files extracted to
  `public/assets/items/<defId>.png` with the mapping + licence text in
  `public/assets/items/README-license.txt` (also copied into `dist/` by the
  build). Defs carry `asset` paths; App renders `<img>` in shop/stash/
  placed/masks/drag ghost/battle boards/projectiles with emoji fallback.
  Pan/Searing Pan/banana/carrot/whetstone/gems/potion/platter keep emoji
  (no suitable art in this pack). The Polyy.AI CC0 pack was identified
  (CC0 1.0 per its itch page) but not needed once Antahonist landed.
- **Savestates:** Ctrl+1–3 save / 1–3 load placed+stash (localStorage,
  sanitized on load). Shop reserve/sales overhaul and classes/bags remain
  explicitly deferred (§9).

## 8c. ✅ Landed 2026-12-15: rename to Isekai Inventory + Portal Twilight colour scheme

Display-only rename + retheme per `COLOR_SCHEME.md` (§7 checklist followed):
page `<title>`, header `<h1>` (🌀🎒) with "Pocket-Sekai Auto Battles"
subtitle, both footers (non-affiliation note kept), `README.md` title/intro,
and this file's title/status. Item def ids, tags, mechanics, folder/package
name and saved ghost data (incl. `backpack-wars:*` localStorage keys) are
unchanged; historical §7 mentions and `REFRAME.md`/`legacy-vanilla/` untouched.

Colours: `:root` tokens from `COLOR_SCHEME.md` §5 added to `src/index.css`;
rarity fills (Common `#D9D2C3`, Rare `#57B8FF`, Epic `#A06BFF`, Legendary
`#FFC94D`, Godly portal gradient + `.btn-primary` sakura→coral), backpack
grid/cells, twilight sky + portal-glow sun, hill SVG fills (`#241743` far /
`#17102E` near + cream crest), cream stat plates with red ribbon, semantic
bars/floaters (HP `#FF5277`, stamina `#3EE6D2`, guard `#6EC6FF`, poison
`#C77DFF`, fatigue dusk violet, crit gold, heal mint), night overlay tinted
toward `#0D0820`. In `App.jsx` the old Tailwind palette (`#241d33`, `#2e2442`,
`#4a3a66`, `#17131f`, `#6d4c2f`, `#ffe9bd`, amber/red/stone utilities) was
replaced with violet panels `#2E2452`/`#3D3170`, moon-lavender borders
`#8B7BB8`, star-cream text `#FFF1CF`, muted lavender `#9A8FB5` and sakura
primary buttons — cream-on-violet / ink-on-cream kept AA. Verified:
`npm.cmd run build` ✓, dev server 5173 serves updated `App.jsx`/`index.css`
(HTTP 200; grep: old hexes absent from `src/`, new title present).

## 8d. Landed 2026-12-15: tiered enemy roster (Slime to Demon Lord) + licensed enemy sprites

Session `ses_d85c9b73affeFV012xGis9g6F8`. Verified in-session:
`npm.cmd run build` passes; 86-check headless Node suite passes (deleted
after run) — r1 slime-tier only, r10/20/30/40 demon-lord boss, no demon-lord
off-cycle, no slimes at r17+, every roster entry has name+monogram+attack
with no emoji characters, every referenced asset exists on disk, every
`public/assets/enemies/*.png` is mapped in its README-license.txt, and the
stamina-fizzle / accuracy-0-miss / poison-no-decay regressions still pass.

- **Round-tiered roster** (`MONSTER_ROSTER` in `src/game/items.js`, replacing
  the flat random pick): eligible pool = current tier band + previous tier
  band (`monsterPoolForRound`); r1 slime/pink-slime, r3 cave-bat/mushroom,
  r5 goblin, r6 wild-boar, r7 skeleton, r8 giant-spider (poison), r9 dire-wolf,
  r10 orc-brute (normal pool; boss round 10 overrides to Demon Lord, so orc
  first actually appears r11 in the previous band — documented choice),
  r11 troll, r12 oni, r14 dark-knight, r15 dragon-whelp, r17 young-dragon,
  r19 ancient-dragon, boss `demon-lord` every round divisible by 10 (HP x1.8
  +15/cycle and damage +2+2/cycle on top of the existing round formulas;
  name gains a cycle suffix from cycle 2, e.g. "Demon Lord 3"). Each entry:
  id, name, monogram, minRound, attack label, optional `asset`, poison only
  on giant-spider + demon-lord. `makeMonster` returns the previous combatant
  shape plus `enemyId`, `boss`, `asset`, `monogram`; weapon `icon` is now ""
  with the attack `label` kept. Ghost combatants gain `asset`/`monogram`
  passthrough in `combatantFromPlaced` (ghosts.js passes the spectre sprite).
- **Licensed enemy sprites landed (15 PNGs)** in `public/assets/enemies/`,
  extracted/trimmed/resized (max 512px, transparent) with full licence text
  + file-to-enemy mapping in `public/assets/enemies/README-license.txt`:
  (a) **TrulyMalicious "Cute monster Set #1 free version"** — licence READ
  from the zip's own `read_me.txt`: **CC-BY 4.0** (copy/redistribute/remix
  for any purpose including commercially; must credit TrulyMalicious —
  credited in README-license.txt and README). Files: cave-bat, goblin,
  skeleton, giant-spider, dire-wolf, troll, dark-knight (source: armor),
  young-dragon, dragon-whelp + ancient-dragon (documented hue-shift
  recolours of dragon.png), demon-lord (source: red imp), ghost (source:
  spirit). (b) **SpriteCanvas "Free CC0 Fantasy Monster Sprites"** — licence
  READ from `LICENSE.txt` in each monster folder in the zip: **CC0 1.0**
  (copy/modify/distribute including commercially, no credit required).
  Sprite-sheet frames sliced at documented coordinates (idle frame 0:
  slime cell 178x164 at 0,0; mushroom cell 221x156 at 0,0): slime,
  pink-slime (hue-shift recolour), mushroom.
- **No-emoji follow-up applied to this slice:** enemies with no verified
  sprite (wild-boar, orc-brute, oni) use a plain-text monogram badge, and
  `EnemyAvatar` in App.jsx renders the PNG when `asset` exists else the
  monogram — at the opponent preview card, battle-stage enemy character,
  and monster mini-board placeholder. Monster/ghost combatant `icon` fields
  are now monogram text ("GS", "GH", ...), weapon icons empty; item/player
  emoji elsewhere is untouched (out of scope).
- Antahonist's newer chibi creature/villain packs were checked but are paid
  (not free), so they were not used; the two packs above were already
  licence-clean and free.

## 8f. Landed 2026-12-15: asset coverage (434/434 PNGs, zero emoji icons) + iconic anime weapon renames

Subagent session (asset-coverage + weapon-rename slice), verified in-session:
`npm.cmd run build` passes; a 22-check headless Node suite passed (deleted
after run) — 434 defs, every def's `asset` file exists on disk and is a valid
PNG, zero codepoints above U+1F000 in all of `src/game/items.js`, every
`icon` is a 1-3 letter monogram, all 125 weapon names unique, core 12 names
unchanged, 90 weapon renames applied with no duplicates against the core
names, all 434 PNGs in `public/assets/items/` mapped in its
README-license.txt, sanitizeLayout (rect + L-mask + overlap rejection), shop
sampling (2000 draws, 0 recipeOnly, 420 distinct), kusanagi recipe merge, and
HTTP 200 from the untouched dev server on 5173 for 8 sampled new assets.

- **Assets (434/434):** 46 pre-existing Antahonist files unchanged; **138 new
  CC0 icons** extracted (trimmed, transparent, max 128px) from licence-verified
  packs whose own licence files were read in-zip: Kenney Food Kit (24 direct
  previews + 3 documented recolours: mananana blue, searing-pan hot tint,
  cupcake-staff pink), Kenney Board Game Icons (12 chess pieces — the pack's
  default pieces are white-filled, so white defs use them as-is and black
  defs are inverted dark fills with light outlines — + 11 card/suit icons),
  Kenney Game Icons + expansion (wrench and gear recoloured steel grey),
  Pixemith Free Item Icon Pack by ArslanEren-Dev (potions/flasks/vials, gems,
  crystal, orbs, runes, scrolls, torches/candles-as-lanterns, herb/flower,
  ingot, jar-as-laboratory, bomb, crown, coin/coinbag/chest families, hide;
  16px sources upscaled 8x nearest-neighbour), and Kettoman sheet slices
  (heart-container, king-crown, poison-ivy leaf, shiny-shell spiral,
  heart-of-darkness recoloured heart; 8x8 grid of 16px cells, coordinates in
  the licence file). Investigated but not used: game-icons.net (CC BY 3.0 —
  per-author attribution; CC0 packs already covered the gaps, and no
  game-icons.net art is shipped), Riclmbr 300-icon pack (store page now
  requires purchase, minimum USD 3.24), Kenney Generic Items (numbered files
  with no names, cannot be matched reliably). **250 defs still unmatched got
  GENERATED fallbacks** from `tools/generate-fallback-icons.py` (rarity
  squircle tile + PIL-primitive motif + monogram; marked GENERATED in the
  licence file). Full per-file mapping + licence quotes:
  `public/assets/items/README-license.txt`.
- **Wire-up:** every def in `items.js` now sets `asset: "/assets/items/<id>.png"`;
  all emoji `icon` values replaced with 1-3 letter monograms (the field is now
  only a fallback label). `ItemIcon` in App.jsx already rendered `<img>` for
  asset defs in shop/stash/placed/drag/recipe-book/projectiles; its mini-board
  (`MiniBackpack`) and masked-drag spots rendered raw icon text and now render
  `ItemIcon` (first mask cell only). The `.icon-mono` CSS fallback is retained
  but unreachable in practice.
- **Weapon renames (display `name` only; ids/tags/mechanics unchanged):** the
  12 core iconic names are unchanged (Wado Ichimonji, Rule Breaker, Gae Bolg,
  Mjolnir, Agni Gandiva, Dragonslayer, Excalibur, Fuin no Tsue, Ruyi Jingu
  Bang, Muramasa, Sandai Kitetsu, Ryujin Jakka). 90 of the remaining 113
  weapons were renamed to genuine named weapons matched by form (each
  name+series verified by web search before use; "invented" below means no
  genuine named equivalent fits the form, so a distinctive new name was coined
  and is labelled as invented here — never presented as a real series weapon):

| Old name | New name | Series / origin |
|---|---|---|
| Amethyst Whelp | Skiadrum | Fairy Tail |
| Armored Courage Puppy | Akamaru | Naruto |
| Artifact Stone: Cold | Shikon Jewel | Inuyasha |
| Artifact Stone: Heat | Philosopher's Stone | Fullmetal Alchemist |
| Belladonna's Shade | Ashisogi Jizo | Bleach |
| Belladonna's Whisper | Suzumushi | Bleach |
| Blazing Spear | Gae Dearg | Fate/stay night |
| Blood Harvester | Reaper's Death Scythe | Black Butler (reaper scythes) |
| Bloodthorne | Thornblood Bow | invented |
| Bloody Dagger | Kurikara | Blue Exorcist |
| Blowgun | Cherrywood Fukiya | invented |
| Boomerang | Hiraikotsu | Inuyasha |
| Brass Knuckles | Jarngreipr | Record of Ragnarok |
| Broom | Witch's Broom | invented |
| Burning Blade | Engetsu | Bleach |
| Burning Sword | Tobiume | Bleach |
| Burning Torch | Pyrebrand Torch | invented |
| Chain Whip | Jakotsuto | Inuyasha |
| Chainsaw | Mystletainn | Is This a Zombie? |
| Claws of Attack | Goraishi | Inuyasha |
| Courage Puppy | Ein | Cowboy Bebop |
| Critwood Staff | Critwood Heartstaff | invented |
| Crossblades | Kanshou and Bakuya | Fate/stay night |
| Crossbow | Saint's Arbalest | invented |
| Cursed Dagger | Nidai Kitetsu | One Piece |
| Darksaber | Elucidator | Sword Art Online |
| Death Scythe | Soul Scythe | Soul Eater |
| Double Axe | Yamabiko | One Piece |
| Dragon Knight | Balmung | Fire Emblem |
| Emerald Whelp | Zirconis | Fairy Tail |
| Enraged Phoenix | Phoenix Feather | Saint Seiya |
| Falcon Blade | Yubashiri | One Piece |
| Fancy Fencing Rapier | Lambent Light | Sword Art Online |
| Flail | Himejima's Spiked Flail | Demon Slayer |
| Flame Whip | Magic Whip | Fairy Tail |
| Forest Dragon | Falchion | Fire Emblem |
| Forging Hammer | Iron Hammer | D.Gray-man |
| Fortuna's Grace | Sagittarius Golden Bow | Saint Seiya |
| Frostbite | Sode no Shirayuki | Bleach |
| Halberd | Fangtian Huaji | Record of Ragnarok |
| Hero Longsword | Caliburn | Fate/stay night |
| Hero Sword | Durandal | Fate/stay night |
| Holy Spear | Lance of Longinus | Neon Genesis Evangelion |
| Hungry Blade | Kubikiribocho | Naruto |
| Ice Dragon | Weisslogia | Fairy Tail |
| Impractically Large Bloodthorne | Gram | Fate/stay night |
| Impractically Large Greatsword | Zangetsu | Bleach |
| Javelin | Hrunting | Fate/stay night |
| Lightning Staff | Vajra | Fate/stay night |
| Lightsaber | Beam Saber | Mobile Suit Gundam |
| Longbow | Sacred Longbow of Mount Azusa | Inuyasha |
| Mace | Hassaikai | One Piece |
| Magic Torch | Firebrand Torch | invented |
| Manathirst | Samehada | Naruto |
| Molten Dagger | Inverted Spear of Heaven | Jujutsu Kaisen |
| Molten Greatsword | Caladbolg II | Fate/stay night |
| Molten Spear | Gae Buidhe | Fate/stay night |
| Null Blade | Kyoka Suigetsu | Bleach |
| Obsidian Dragon | Acnologia | Fairy Tail |
| Panzer Dragon | Metalicana | Fairy Tail |
| Poison Dagger | Murasame | Akame ga Kill! |
| Poison Spear | Venomspike Spear | invented |
| Prismatic Sword | Senbonzakura | Bleach |
| Pumpkin | Jack-o'-Lantern | invented |
| Ripsaw Blade | Serrated Nichirin Blades | Demon Slayer |
| Ruby Chonk | Happy | Fairy Tail |
| Ruby Whelp | Igneel | Fairy Tail |
| Sapphire Whelp | Grandeeney | Fairy Tail |
| Scimitar | Kikoku | One Piece |
| Scissorswords | Scissor Blade | Kill la Kill |
| Serpent Staff | Uroboros Staff | invented |
| Shortbow | Saigu-Yumi | Inuyasha |
| Shovel | Gravedigger's Shovel | invented |
| Sling | Sling of David | invented (biblical sling, assignment invented) |
| Snow Stick | Hyorinmaru | Bleach |
| Spectral Dagger | Tensa Zangetsu | Bleach |
| Spiked Staff | Shakujo | Inuyasha |
| Staff of Fire | Nintojo | Inuyasha |
| Stone | Lonely Boulder | invented |
| Thorn Whip | Briarlash Whip | invented |
| Thornbloom | Thornbloom Scepter | invented |
| Throwing Knife | Flying Raijin Kunai | Naruto |
| Torch | Ember Torch | invented |
| Tusk Piercer | Boarfang Piercer | invented |
| Tusk Poker | Boarfang Poker | invented |
| Very Long Spear | Gungnir | Fate/stay night |
| Villain Sword | Yoru | One Piece |
| War Pick | Kabutowari | Naruto |
| War Scythe | Kazeshini | Bleach |
| Wrench | Torque Wrench | invented |

- **Weapons deliberately kept (23):** pan (Moonlit Frying Pan, invented food weapon); searing-pan (Searing Pan, invented food weapon); artifact-stone-death (Artifact Stone: Death, invented stone); automanaton (Automanaton, invented automaton pun); busted-blade (Busted Blade, invented); cupcake-staff (Cupcake Staff, invented food weapon); cupdrake (Cupdrake, invented creature pun); daggerang (Daggerang, invented pun); dancing-dragon (Dancing Dragon, invented creature name); eggscalibur (Eggscalibur, invented pun); fortuna-s-hope (Fortuna's Hope, invented); jynx-staff (Jynx Staff, Pokemon-adjacent deliberate); pandamonium (Pandamonium, invented pun); phoenix (Phoenix, creature name kept); pop (Pop, creature name kept); shell-totem (Shell Totem, invented); squirrel-archer (Squirrel Archer, creature name kept); staff-of-unhealing (Staff of Unhealing, invented); stone-golem (Stone Golem, creature name kept); stuff-throwinator (Stuff-Throwinator, invented); thor-s-hammer (Thor's Hammer, already iconic; distinct from core Mjolnir); thunder-drake (Thunder Drake, creature name kept); water-elemental (Water Elemental, creature name kept). `thor-s-hammer` keeps
  Thor's Hammer (already iconic and a different string from the core Mjolnir).
  Note: Mystletainn was verified as Haruna's named chainsaw (Is This a Zombie?)
  and assigned to `chainsaw`, not to a scythe.
- Renames by form, briefly: dual blades to Kanshou and Bakuya; rapier to
  Lambent Light; thrown knife to the Flying Raijin Kunai; boomerang to
  Hiraikotsu; halberd to Fangtian Huaji; scythes to Soul Scythe / Kazeshini /
  Reaper's Death Scythe; longbow/shortbow to the Azusa longbow and Saigu-Yumi;
  energy blade to the RX-78-2 Beam Saber; dragon-pet weapons to Fairy Tail's
  named dragons (Igneel, Zirconis, Metalicana, Grandeeney, Skiadrum,
  Weisslogia, Acnologia) plus Falchion/Balmung for the blade-form dragon pets;
  dog pets to Ein (Cowboy Bebop) and Akamaru (Naruto).

## 8h. ✅ Landed 2026-12-16: wiki gold/shop economy replaces the homebrew economy

Subagent (gold-shop-economy slice), verified in-session: `npm.cmd run build`
✓; 28-check headless Node suite ✓ all PASS (deleted after run) — gold table
rounds 1–18 + clamp, reroll progression 1,1,1,1,2,2, sale frequency 10.17%
over 12,000 slots (7–13% band), odd-price ceil sale/sell rounding (5g→3g,
9g→5g), rerollShopSlots replaces only sold slots and preserves unsold +
reserved (input untouched), carryReservedShop keeps reserved in place,
makeShop yields 3 slots, first-buy-free resolution, shop-entered gold/gems,
Bunch of Coins flat sell, 434 defs/unique ids, sanitizeLayout ok, kusanagi
recipe merge ok, zero emoji-range codepoints in items.js/App.jsx. Full wiki
research (tables, citations, deferral reasons) is in the §5 gold subsection.

- **Economy:** `GOLD_BY_ROUND`/`goldForRound` (13 start; r1–18 wiki table;
  clamp 16 beyond r18 documented in code), unspent gold carries over, interest
  and win-bonus gold removed (wins/lives/HP untouched). `handleNextRound`
  pays round income + PLACED shop-entered effects; run restart resets to
  round-1 gold with a fresh shop (reserves do not carry into a restart).
- **Shop:** `rerollCostForCount` (1g x4 per visit, then 2g; `rerollsUsedThisRound`
  state reset per round/restart), reroll replaces sold slots only via pure
  `rerollShopSlots(shop, drawFn, roll)`; `toggleReserve` per-slot Reserve/
  Locked button (left-click), reserved survives rerolls + next round via pure
  `carryReservedShop`, buying clears reserve; sold slots stay sold until
  reroll (no immediate refill). `makeShop`/`rerollShopSlots` roll 10% sale per
  fresh slot; `priceForSlot`/`salePriceOf` = ceil(price/2); shop cards show
  SALE tag + struck-through original, RESERVED badge/ring, Locked button.
  `sellPriceOf` is now ceil(price/2) (or flat `sellValue` override).
- **Gold items (5 existing defs adapted in place — 434 count, assets and ids
  unchanged):** Piggybank + Lucky Piggy pay 1g per shop entry while placed
  (`economy.shopEnteredGold`, old wrong Regen passives removed; Lucky Piggy's
  Luck/chance boost not modelled); Box of Riches generates 1 random gem and
  Piggy of Riches 2 to the stash on shop entry while placed; Bunch of Coins
  flat-sells for 5g at wiki price 9 (no arbitrage); Customer Card makes the
  first purchase per round free while placed (adaptation via
  `hasFirstBuyFree`/`resolveBuyPrice` + `customerFreeUsed` flag; wiki
  rarity-up/trade deferred, no trade system). Deferred with reasons in §5/§6:
  Bag of Giving, Platinum Customer Card, Lil Chestnut gold-scaling, max-HP
  piggy effects.
- **Deviations kept by direction/design:** 3 shop slots (wiki 5), fixed
  tier-weight shop odds (wiki per-round odds table not adopted), flat 30 HP
  (wiki HP-by-round not adopted). Concurrency guard honoured: no `asset`
  fields or `ItemIcon` rendering changed (the other agent's art slice is
  unaffected); dev server on 5173 untouched.

## 8i. Landed 2026-12-16: animated battle attack effects (DOM/CSS sprite strips, no Three.js)
Subagent (battle-attack-effects slice) from `attack-effects-packs.zip`. All six
nested pack licences were read in-zip (recorded in
`public/assets/effects/README-license.txt`): Spellspark Free + Sword Slash
Pixel FX are **CC0 1.0**; Chucky Elemental Spells sample, Walrus Elemental
Magic VFX Lite, cs5475 Free Pixel Slashes and Mira Forge Hit & Impact Sparks
all allow personal+commercial use inside a game (edit/recolor OK) with **no
attribution required** (credit appreciated for Chucky/Mira Forge, recorded)
and a ban on reselling/redistributing the raw files standalone — honoured by
shipping only in-game display sizes inside this app. 21 sheets ship in
`public/assets/effects/` (grid sheets sliced to single-row strips where
needed; ice/arcane variants reuse CC0 fire strips via CSS hue-rotate).
Mapping (`src/game/effects.js`, pure): blade->slash (heavy blade->swing),
fire-named/tagged->fire (Agni Gandiva bow->ranged+fire element), frostbite/
Sode no Shirayuki->ice, lightning staff->lightning, arcane tag->arcane bolt,
ranged->projectile icon + steel spark, blunt->impact ring, poison identity/
stat->venom slash. Battle attack events carry additive `effectKind`/
`effectElement`; `combatantFromPlaced` passes weapon `id`/`tags` through.
Rendering (`src/components/AttackEffects.jsx` + append-only CSS in
index.css): DOM/CSS steps() sprite strips over the existing dashed-trail /
item-cell-to-character flight (projectile sprites for fire/arcane/ice/
ranged-fire kinds, weapon icon otherwise), impact/crit/blocked-ring/miss
bursts at the target, duration inverse to battle speed, cleared when
paused/over, reduced-motion text fallback. **Three.js rejected at the time**
(the stage is DOM, art is 2D strips, and coordinates/trails already exist);
that call was later superseded by §8k below, which adds a Three.js particle
trail on top of this exact overlay (sprite flight/impacts unchanged).
Verified: `npm.cmd run build` passes; 76-check headless suite passes
(deleted): representative weapon mappings, every referenced sheet exists +
licence-mapped, combatant tags passthrough, full battle terminates with
events carrying effectKind and legacy fields intact, zero >U+1F000
codepoints in touched src files; dev server on 5173 untouched (no watcher
crash; HTTP 200 for App.jsx, the component and a sample effect sheet).

## 8k. Landed 2026-12-16: Three.js particle attack trail replaces dashed SVG trail

Subagent session (particle-trail slice), verified in-session: `npm.cmd run
build` passes; 46-check headless Node suite passes (deleted after run);
dev server on 5173 untouched (no restart; HTTP 200 for TrailRenderer.jsx,
AttackEffects.jsx, App.jsx). A live battle cannot be screenshotted
headlessly without interaction, so no visual pass of the in-battle trail
was captured — build + served-module + headless checks only.

- **Dependency:** `three` ^0.187.0 (MIT) installed via `npm.cmd`. Loaded by
  dynamic `import("three")` inside TrailRenderer mount, so it code-splits:
  main bundle 450.95 kB -> 459.48 kB (+8.53 kB, gzip 113.55 -> 117.16 kB)
  and a separate `three.module` chunk of 753.49 kB (gzip 192.67 kB) fetched
  only when the battle screen mounts the trail. No new art assets.
- **TrailRenderer (`src/components/TrailRenderer.jsx`):** one WebGL canvas
  (absolute inset-0, pointer-events none, `.trail-canvas` z-36 between the
  old SVG trail z-35 and projectiles z-40) covering the stage. Orthographic
  camera mapped to stage pixels (ResizeObserver on the canvas parent,
  devicePixelRatio capped at 2); attack source/target stage percentages are
  converted to pixels then centred ortho coordinates. Pooled BufferGeometry
  (cap 1500) + custom ShaderMaterial (per-particle size/alpha/colour
  attributes, additive blending, depth test/write off) sampling a soft round
  sprite generated procedurally on a canvas. During each attack's travel
  window (shared `travelMsForSpeed`) it spawns element-coloured particles at
  the interpolated projectile head with perpendicular jitter; on arrival a
  burst fires (crit larger/brighter/whitened, blocked blue-grey #9CC3E5,
  miss faint grey wisp). Particles drift with drag + slight downward drift,
  shrink and fade over 300-500ms scaled by battle speed. The rAF loop runs
  only while attacks are in flight or particles are alive (idle cost ~zero)
  and renderer/geometry/material/texture are disposed on unmount.
- **Shared helpers (`src/game/effects.js`):** the TRAIL_COLOR map moved out
  of AttackEffects.jsx into `TRAIL_COLORS` (+ `trailColorForElement`, every
  preset also carries `trailColor`); `travelMsForSpeed(speed)` (360ms at x1,
  inverse-scaled, 120ms floor) is now the single travel-life source used by
  both AttackEffects CSS flight and TrailRenderer spawning.
- **Fallbacks preserved:** AttackEffects returns null when paused (overlay
  and WebGL layer clear), keeps the reduced-motion text-impact branch (no
  TrailRenderer mounted), and keeps the per-attack SVG dashed line whenever
  TrailRenderer has not reported active (lazy load pending, import failure,
  or WebGL context creation failure). App.jsx, battle logic, sprite
  projectiles/impacts, HIT/CRIT/BLOCKED/MISS labels and floaters untouched;
  `.attack-trail` CSS retained for the fallback path, `.trail-canvas`
  appended append-only in index.css.

## 8j. Landed 2026-12-16: remaining generated-fallback art replaced from fallback-assets-packs.zip (40 defs + wild-boar enemy)

Subagent session (fallback-hunt replacement slice). Verified in-session:
`npm.cmd run build` passes; a 14-check headless Node suite passes (deleted
after run) — 434 defs all with existing assets, FALLBACK_ITEMS.md remainder
rows (25) exactly equal the licence-file GENERATED rows (25) as sets, all
40 replaced PNGs exist, are valid PNGs and hash-differ from the old
generated tiles, zero emoji-range codepoints in `src/game/items.js`, all
434 item PNGs mapped in `README-license.txt`, wild-boar asset+file present
with orc-brute/oni still monogram-only; dev server on 5173 untouched (no
EBUSY watcher crash; HTTP 200 for 5 sampled new item assets, the boar
enemy PNG and `items.js`). All 40 replacements plus 2 rejected trials were
visually spot-checked on contact sheets.

- **Licence audit (all 10 sub-packs in `fallback-assets-packs.zip`, read in-zip;
  full verdicts + terms in `public/assets/items/README-license.txt`):**
  Nasha's Cozy Pets (commercial+modify, no credit) SHIP; DogPack by creedey
  (commercial+modify) SHIP; Pixel Animals by pulsarcp **CC0** SHIP; Free Pets
  Pack by Frakassets **CC BY 4.0** SHIP (credit recorded in licence file +
  README.md); Cozy Critters by voxmill (commercial+modify) SHIP-clean but
  unused; Slime Essentials by Sprite Kitchen — no in-zip licence, store page
  grants personal+commercial use and colour modification (credit appreciated)
  SHIP on store-page basis; Slime Monster by Adriano Verissimo (commercial use
  stated, no explicit modify grant) audited but UNUSED; Creature & Pet Starter
  by JustaDev101 (commercial+modify) SHIP; Pixel Farm Animals by reodesuxz
  (commercial+modify, no credit required) SHIP; Pond Life by bobkingg **CC0**
  SHIP (licence file's boilerplate says "audio files" but the in-zip README
  confirms the sprites are CC0).
- **Replaced (40 of 65):** 6 puppies (Nasha shiba/corgi + DogPack grey/tan/
  husky), 9 gooberts/slimes (Creature slime recolours incl. a composited gold
  crown for king-goobert + Slime Essentials fire/green/poison idle frames),
  2 hedgehogs (Frakassets hedgehog-brown Idle_South_00 cell x=0 y=128 32x32,
  lit+shine composited; hyper is an orange mono recolour), 4 eggs (Creature
  eggs mono purple/green/red/blue), 3 turtles (pond CC0 + pulsar + teal mono),
  2 frogs (pond + pulsar olive mono), 3 birds (crow/jynx creature birds mono,
  paradise-birb farm duck mono pink), rat (farm mouse), 3 collars (Creature
  collar mono wood/blue/stone), dragon-knight + dragon-nest (Creature
  dragon/nest mono), mage-hat (Creature witch hat), mecha-bat (pulsar bat
  mono steel), spirit-bells (Creature bell mono gold), blueberries (Creature
  berries mono blue), rope (Nasha knotted rope toy). Reproducible script:
  `tools/crop-fallback-pack.py` (reads the umbrella zip nested archives;
  mono = luminance monochrome, hue = HSV rotation, both documented per file
  in the licence file).
- **Enemy bonus:** wild-boar filled from Pixel Farm Animals
  `PNG/128x128_x4/swine/boar.png` (trimmed, 256px) at
  `public/assets/enemies/wild-boar.png`, roster entry gained only its `asset`
  field; licence recorded in `public/assets/enemies/README-license.txt`.
  orc-brute and oni remain monogram-only (no clean orc/oni match in the
  bundle).
- **Remaining generated fallbacks: 25** (down from 65): automanaton, broom,
  chainsaw, chess-board, claws-of-attack, con-trap-tron, cubert,
  employee-uniform, fedora, hypercube, mr/mrs-struggles,
  owl-spirit-companion, pandamonium, rat-chef, resistor, scale,
  shovel-b01-3000, sloth, snake, spiked-wall, spring-loader, squirrel,
  vineweave-basket, wolpertinger. Two visual trials were rejected and kept
  generated (pandamonium grey-bear does not read as a panda; fedora art is a
  top hat). No def ids, names, tags or mechanics changed; already-real art
  untouched. Do NOT re-run `tools/generate-fallback-icons.py` wholesale.

## 8g. Landed 2026-12-16: generated fallback art replaced with licence-verified pack art (185 defs)

Subagent session (fallback-art replacement slice). Verified in-session:
`npm.cmd run build` passes; an 8-check headless Node suite passed (deleted after
run) — 434 defs, every `asset` file exists, is a valid PNG and is at most
256px; zero emoji-range codepoints in `src/game/items.js`; licence-file
GENERATED rows = 65 and new pack rows = 185 (no overlap, 185+65=250); every
PNG in `public/assets/items/` is mapped in `README-license.txt`; HTTP 200 from
the untouched dev server on 5173 for 8 sampled new assets. The dev server did
NOT die during the copy pass (checked after; §10 EBUSY note still applies to
large files). All 191 initially-replaced icons were visually spot-checked on
contact sheets; 6 weak matches (sloth face icon, 4 egg-jar recolours,
employee-uniform outfit) were reverted to their generated tiles.

- **Archives inspected (all in project root, gitignored *.zip, none committed;
  extracted only to the temp asset-hunt scratch folder):**
  ancient-arms-sampler, anime-assets-packs (10 sub-packs), Free_32x32_Potion_Pack,
  free-assets-packs (6 sub-packs), Marginal_free_pack,
  Voidlune_Gothic_Weapons_FREE_Sample, Weapon_Asset_Pack. Per-pack licence
  verdicts, source URLs, exact terms summaries and the full file->def mapping
  (with sheet coordinates / recolour transforms) are appended in
  `public/assets/items/README-license.txt`; the reproducible crop script is
  `tools/replace-fallback-art.py`.
- **Used (185):** Wuxia Weapon Icons by Orh Studio, CC0 (37 weapons by form x
  material tier); Pixarts 70-icon sample, commercial licence in its README
  (49); Pixel Magic Spell Effects Icons by reodesuxz, commercial licence (28);
  100 Magical Girl Pixel Art Icons by Alex Kovacs, **CC BY 4.0** (16 —
  attribution recorded in the licence file and README.md); Weapon Asset Pack,
  commercial licence (15); Medieval Items Props LARGE by TheBeesKnees13,
  in-zip README licence (16, numbered files identified visually, incl. an
  AI-created set as stated in its README); spellbooks sheet by iguiw,
  commercial licence (6 cells); MedievalMore free weapon icons, store-page
  commercial terms (5 numbered swords); In The Void RPG icons, store-page
  commercial terms (6 strip slices: 3 gems + 2 armours + boots);
  Free Dark Magic Pixel Effects by cs5475, CC0 (2 strip frames); Cats Pack by
  Suzana Assets, CC0 per store-page asset-licence field (2 frames);
  Voidlune Gothic Weapons sample (1 bow); Ancient Arms sampler by LumioLab
  (1 sword frame); Free Pixel Portals & Runes by Mira Forge (1 portal frame).
  By def kind: 78 weapons, 26 defence/armour/accessory, 18 pets, 6 bags,
  57 other supports (amulets, badges, books, runes, cubes, eggs-as-generics
  reverted — see below).
- **Rejected / verified-unused:** Fantasy Weapon Icons by TheSquawkyRaven —
  REJECTED, in-zip licence is NON-COMMERCIAL ONLY. Anime Dark Sorceress
  (ssjin3) — REJECTED, no licence file or store-page terms found (unclear).
  Zanipixels magic swords (licence in readme.docx inside the .rar: commercial
  OK, credit requested) — verified but unused (tiny in-frame 16px swords).
  Anokolisa Pixel Crawler (Terms.txt: commercial OK) — verified but unused
  (top-down sheets, no clean item matches). Free 32x32 Potion Pack and
  Marginal Free Pack (both commercial-use READMEs) — verified but unused (no
  generated potion defs; Marginal's grim urban style is off-theme). MedievalMore,
  In The Void and Cats Pack ship no licence file, so their itch store-page
  texts/fields were read and are quoted in the licence file.
- **Remaining generated fallbacks: 65** (down from 250). Full list is the
  trimmed GENERATED section in the licence file; mostly pet creatures with no
  licence-clean animal art in any archive (puppies, turtles, frogs, birds,
  food gooberts, rat), plus acorn/blue-sage collars, blueberries, broom,
  chainsaw, chess-board, claws-of-attack, con-trap-tron, dragon-knight,
  dragon-nest, employee-uniform, fedora, hypercube, king-goobert, mage-hat,
  mecha-bat, mr/mrs-struggles, pandamonium, resistor, rope, ruby-chonk, scale,
  shovel-b01-3000, snake, spiked-collar, spiked-wall, spirit-bells,
  spring-loader, vineweave-basket and the 4 coloured eggs + sloth reverted
  after visual review. Already-real Antahonist/CC0 art (184 defs) was left
  untouched; no def ids, names, tags or mechanics changed.

## 8e. Landed 2026-12-15: item/weapon content expansion toward wiki parity (408 defs + 4 recipes)

Research (staged slice, subagent): 459 type-listings / 434 unique grid items
on the wiki Items navbox (Cargo API unavailable there); breakdown Accessory
117, Weapon 110, Pet 76, Bag 27, Food 20, Potion 18, Gemstone 14, Armor 13,
Chess Piece 12, Spell 11, Shield 10, Helmet 9, Playing Card 8, Shoes 5, Book
5, Gloves 4; Skills 58 + 7 classes excluded as separate systems. The staged
defs used existing mechanics only (bags/pets/books/spells as plain grid
items, no container slots; new gems loose-only pending socketed effects);
30 carry Antahonist PNGs from the §8b pack (mapping in
`public/assets/items/README-license.txt`), 378 use 1–3 letter monograms, no
emoji in any new def. Staged-only verification then: `node --check` +
13-check headless suite, all PASS (deleted).

Integration (this slice, after §8d landed — nothing in §8d regressed):
`NEW_ITEM_DEFS` (408) appended to `ITEM_DEFS` in `src/game/items.js` after
the original 26 (ids/order/`recipeOnly` flags preserved; 434 total) and
`NEW_RECIPES` (4: eggscalibur, pandamonium, blood-harvester, frostbite)
appended to `RECIPES` (9 total; results unique and `recipeOnly`). The staged
`src/game/items-expansion.js` was then deleted (nothing imported it; its
EXPANSION_* research constants live on in this section). Shop balance pass:
per-def weights replaced by a tier-first draw (`SHOP_TIER_WEIGHTS` =
common 70 / rare 25 / epic 5 / legendary 5 per SLOT, then uniform in tier;
pool 278 common / 101 rare / 46 epic — intended-legendary defs are recorded
as epic, so no `legendary`-rarity def exists yet); reroll/sell unchanged.
Rendering: `ItemIcon`/`MiniBackpack`/drag-ghost/projectile monogram text now
gets the `.icon-mono` badge (`isMonogramDef` in App.jsx, CSS in
`src/index.css`); asset `<img>` rendering untouched; synergy/battle weapon
lines are plain text and read fine with monogram prefixes. Verified:
`npm.cmd run build` ✓; 38-check headless suite ✓ all PASS (deleted) —
434 count + unique ids + original order, 5000 shop samples with zero
recipeOnly draws and all tiers (incl. expansion epics) drawn
(common 3503 / rare 1266 / epic 231), sanitizeLayout old rect + new L-mask
halberd (+ overlap rejection), all 46 asset paths exist, zero emoji in new
def name/icon/desc, eggscalibur canMerge+applyRecipe (+ all 9 recipes),
sword synergy (3–5 + poison), stamina fizzle, poison no-decay, fatigue,
and §8d monster roster spot-checks.

## 8j. Landed 2026-12-16: prep layout locked-viewport fix (supersedes 2026-12-15 single-scroll pass)

Subagent session (prep layout slice), verified in-session: `npm.cmd run build`
passes; headless Edge screenshots at 1366x768 and 1920x1080 checked (details in
the changelog entry below); 20/20 headless Node checks pass (deleted after run)
for the tooltip clamp helper plus the drag-selection CSS/JS hooks. Layout/CSS/
positioning only, plus tooltip mouse-position state; no game-logic changes
(state, handlers, shop/battle/ghost/recipe behaviour unchanged). The 2026-12-15
entry "Three-column prep layout fix (panel consistency, single scroll, contrast)"
is superseded on the scroll strategy: single main scroll is replaced by
per-column internal scrolling.

- **Scroll strategy (locked viewport grid, no page scroll):** prep root is a
  flex column at `h-[100dvh] overflow-hidden`; header `shrink-0` in flow; main
  `flex-1 min-h-0 overflow-hidden` on lg with `lg:[grid-template-rows:minmax(0,1fr)]`
  so all three `.panel-col` sections stretch to the row height; footer `shrink-0`
  in normal flow after main with a solid `#17102E` background (nothing renders
  underneath it). Each column is a flex column whose inner `.panel-scroll`
  wrapper (`flex-1 min-h-0 overflow-y-auto`, `scroll-padding-top: 16px`, thin
  lavender scrollbar) scrolls its own content. Below lg the three columns stack
  and main itself scrolls (`overflow-y-auto lg:overflow-hidden`).
- **Middle column order (exact):** Bag grid, character+stats card (clear `mt-5`
  margin, `relative z-10`, no absolute positioning, `select-none`), held-item
  bar when present, Stash (hint now bright `#FFF1CF`), then Build synergies +
  supports line — all inside the middle panel's scroll area with consistent
  padding. The grid's top rows sit below the in-flow header and can never slide
  under it.
- **Solid panels:** all three `.panel-col` sections use
  `rgba(23,16,46,.92)` with `backdrop-filter: blur(4px)`, 2px lavender border,
  16px radius, shadow. The old transparent-section override rule
  (`.prep-scene section:not(.panel-col)`) and the corner-fading cell rules were
  removed. Bag cells: `rgba(23,16,46,.78)` fill, 1.5px cream border at 60%
  opacity; occupied/valid/invalid/star/socket states keep distinct fills plus
  inset rings.
- **Battle button pinned:** the right column is a flex column; opponent/ghost +
  share cards (and the in-prep battle card when present) scroll in the flex-1
  wrapper, while the Start Battle / Next Round button (`id="battle-start-btn"`),
  its hint line, and the result banner live in a `shrink-0` bottom block with a
  top border and solid tint — always visible at 1366x768 without scrolling.
  The swords glyph was dropped from the button label (no-emoji rule).
- **Tooltip follows the mouse:** `tipPos` state tracks `clientX/Y` on hover and
  move over shop cards, stash items, and placed backpack items; the tooltip is
  hidden while an item is held or a drag is active. The pure exported helper
  `clampTooltipPos(cx, cy, opts)` (320x190 estimate, 8px viewport margins, flips
  horizontally/vertically) also shifts the tooltip left of / above the battle
  button's rect until there is no overlap; rendered via inline left/top with
  `pointer-events: none`. The old fixed bottom-right `.item-tooltip` offsets
  were removed (both duplicate rules).
- **Contrast:** prep disabled buttons moved from 40% to 70-75% opacity (reroll,
  reserve, held-item bar, monster/ghost, save-ghost, merge, Start Battle,
  price tags); stash hint brightened to star-cream. Shop header: Truck-kun
  image is block-level (`relative z-10`, `mb-2`) with the heading below it —
  verified non-overlapping in both screenshots.
- **Drag selection highlight eliminated:** while `dragPos` is non-null the prep
  root gains a `dragging` class with
  `.prep-scene.dragging, .prep-scene.dragging * { user-select: none !important }`;
  the prep root also `preventDefault`s native dragstart, prep images use
  `-webkit-user-drag: none` / `draggable={false}` (knight + both Truck-kun
  images), and the character card is `select-none`. A real pointer drag cannot
  be driven headlessly, so this was verified by code inspection + the Node
  checks for the CSS/class hooks.
- README unchanged (no controls text changed).

## 9. Roadmap / next steps (priority order)

From `REFRAME.md` §7–§8, updated with crawl findings:

1. ✅ **REFRAME Step 2 — trigger engine** landed (§8b).
2. ✅ **New primitives** landed (§8b): mana + payoffs, Fullness, real socketing, L/T masks.
3. ✅ **Recipes** landed (§8b): 5 recipes, pure helpers, recipe book; catalysts supported (none in starter set).
4. **Classes/subclasses/bags:** 7 classes share economy; round-8 subclass
   pick; bags as nested slot containers on an irregular 63-tile board.
   (Grid growth is the natural next structural step — board shape beyond
   6×4 rectangles is now representable via masks, but unlocked-tile logic
   does not exist.)
5. **Shop fidelity:** ✅ per-round wiki gold table, reserve/lock, 10% sales,
   progressive reroll landed (§8h). Remaining: 5 slots (we keep 3 by user
   direction), rarity-by-round odds (fixed tier weights kept), wiki HP-by-round
   table (flat 30 HP kept by instruction), trade offers / Bag of Giving /
   Platinum + Chestnut gold-scaling effects. ✅ Loadout savestates
   (`Ctrl+1–3`/`1–3`) and ✅ star-pattern hover preview landed (§8b).
6. **Assets complete (§8f, polished §8g/§8j):** all 434 defs carry a real PNG
   `asset` (46 Antahonist + 138 licence-verified CC0 icons + 185
   licence-verified pack icons from the user's downloaded archives + 40
   fallback-bundle pack icons (§8j) + 25 generated fallbacks from
   `tools/generate-fallback-icons.py`); no emoji icons remain; the
   `.icon-mono` badge is now only an unreachable fallback label. The 25
   remaining generated defs (mostly objects/mechanisms: gear, cubes,
   struggles, sloth/squirrel/snake) are listed in
   `public/assets/items/README-license.txt` and `FALLBACK_ITEMS.md`.
7. **Multiplayer hardening:** tie `owner_id` to Supabase Auth (`auth.uid()`),
   leaderboard query on `rating`, and — before any ranked trust — move battle
   simulation server-side (Edge Function) so clients can't forge results.
   Live 1v1 rooms (Supabase Realtime / Cloudflare Durable Objects) only after
   async is solid.

Design guardrails (REFRAME §8): ICDs on every proc chain; shop odds must
keep every archetype pivotable; every archetype needs a visible weakness
(wizard ramps slow, food needs space/time, katana hates block); readability
("why did this proc?") is a feature, not polish.

## 10. How agents should work in this repo

1. Read this file + `REFRAME.md` + the specific source files for your slice.
2. Use `npm.cmd` for install/dev/build. Dev server: `npm.cmd run dev`
   (http://127.0.0.1:5173). Don't kill an already-running dev server.
3. **Verify before claiming done:** `npm.cmd run build` must pass, plus a
   headless logic test for engine changes — write it under
   `C:\Users\rohancalape\AppData\Local\Temp\opencode\`, run with `node`,
   then **delete it** (don't commit stray test files unless asked).
4. Preserve: def `id`s, ghost layout shape, `weaponStats()` signature,
   per-pair adjacency dedup, offline play without Supabase keys.
5. Keep scope to the asked slice; name later steps explicitly when deferring.
6. **Update this `CONTEXT.md` in the same session, every time** (mandatory
   gate in §11): refresh the affected status sections (§4 behaviour, §6 gaps,
   §8/§9 roadmap, file map) and append a changelog entry. Also update
   `README.md` when player-facing rules change. A task is not done until
   this file matches the code.
7. Delegate big slices with the `subagent` tool (fresh context — include all
   file paths, constraints, and verification steps in the prompt), then
   independently re-verify the result before reporting it as done.
8. **NEVER use emojis anywhere** — not in UI text/icons, code strings or logs,
   docs, or agent reports. Use SVG icons, asset PNGs, monogram text, CSS
   shapes (coin dots, heart SVGs), or plain words instead. Before finishing
   any slice, scan touched files for codepoints above U+1F000; the count in
   `src/` must stay zero. (Purged 2026-12-15; see changelog.)

## 11. Mandatory update protocol (keep this file current)

**Rule: no code change is "done" until this file is updated in the same
session.** Updating this file is part of the task, not optional follow-up.
Future agents: if you changed behaviour and did not touch this file, you are
not finished — go back and do it before reporting.

### When you must update, do all of these

1. **Status sections** — edit whichever of §3 (file map), §4 (implemented
   behaviour), §6 (gap table), §8 (in-flight/landed), §9 (roadmap) your
   change touched. Delete or rewrite stale claims; do not leave contradicted
   text behind (grep this file for old names/terms after renames).
2. **Changelog entry** — append one entry to the log below (newest first)
   using the template. One entry per landed change, not per file edited.
3. **In-flight work** — when you (or a subagent) start a multi-step slice,
   first add/refresh an "in flight, NOT verified" note in §8 with the session
   id and scope. When it lands, replace that note with the landed summary +
   how it was verified (see §8's history as the example).
4. **README.md** — if player-facing rules/controls changed, update it too.
5. **Date** — bump the "Last updated" line at the top.

### Changelog template (copy this block per entry)

```
### YYYY-MM-DD — Short title
- Session/agent: <id or "main session">
- Files: <paths changed>
- Behaviour: <what players/engine do differently now, in 1–3 bullets/lines>
- Verification: <commands run + results, e.g. build ✓, headless test ✓ (deleted)>
- Known issues / next: <anything deferred or follow-up>
```

### Changelog (newest first)

### 2026-12-16 — Main Menu Profile Card & MMR Rank Emblems
- Session/agent: main session.
- Files: `src/game/ranks.ts` (new), `src/components/RankEmblem.tsx` (new), `src/components/LeaderboardPanel.tsx`, `src/App.tsx`, `CONTEXT.md`.
- Behaviour: converted the main-menu Character Stats card into the player **Profile** card — removed Gold, Health, and Stamina pills; **Sekai Power** now reads the player's MMR rating (`auth.profile.rating` when signed in, else `1000 + wins * 15`); replaced the static `Class: Wanderer` row with **Rank** mapped from MMR across 7 tiers (Bronze `<950`, Silver `950+`, Gold `1100+`, Platinum `1250+`, Diamond `1400+`, Master `1600+`, Grandmaster `1800+`) with original free-use vector SVG `<RankEmblem>` icons beside the rank name (also shown on the Leaderboard).
- Verification: `npm.cmd run lint` (0 errors), `npm.cmd run build` (`tsc --noEmit && vite build`) ✓.
- Known issues / next: none.

### 2026-12-16 — 5 Shop Slots & Round-Scaled HP (25 → 350)
- Session/agent: main session.
- Files: `src/game/items.ts`, `src/game/battle.ts`, `src/game/ghosts.ts`, `src/App.tsx`, `CONTEXT.md`.
- Behaviour:
  - **5 shop slots (`SHOP_SLOTS = 5`):** shop now displays 5 items per visit/reroll (matching Backpack Battles; per-round rarity odds Common 90%→20% / Epic r2 / Legendary r4 / Godly r6 already landed earlier today).
  - **HP growing by round (`HP_BY_ROUND` / `playerMaxHpForRound`):** player max HP scales 25 → 350 across rounds 1–18 (clamped at 350 beyond). Wired into Solo Monster (`makeMonster` HP scales proportionally alongside player HP), Ghost Arena (ghost HP matched to current round for fair fights), Live 1v1, and Live Arena (both players on the same round share the same max HP; `runLossDamage` scales its remaining-HP bonus proportionally so late-round Run HP damage stays balanced).
- Verification: `npm.cmd run lint` (0 errors), `npm.cmd run build` (`tsc --noEmit && vite build`) ✓, headless checks for 5 slots + 25→350 HP table + monster scaling ✓.
- Known issues / next: classes/subclasses and skills remain separate future systems.

### 2026-12-16 — Combat Layers (Reflect/Resist/Dodge/Stun/Invuln/Nullify/Heal), Slot-Aware Gems & Buff/Debuff Sources
- Session/agent: main session.
- Files: `src/game/battle.ts`, `src/game/items.ts`, `src/components/BattleStatPlate.tsx`, `src/App.tsx`, `CONTEXT.md`.
- Behaviour:
  - **Combat layers (`battle.ts`):** added `reflect` (bounces incoming debuffs/stuns back to attacker before Resist), `resist` (negates incoming debuff/stun), `dodge` (evades incoming hit after Accuracy), `stunTimer` (pauses weapon cooldowns & `onTick` schedules) + `stunResist` %, `invulnTimer` (prevents all damage from hits, spikes, poison, fatigue), `nullify` (blocks incoming buff gains), and the healing formula `amount × max(0, 1 + healAmp − healReduce − unhealing × 10%)` across Regen, potions, triggers, Vampirism, and Ruby lifesteal. Fixed Blind check to read attacker's `debuffs.blind`. All randomness remains seeded via `battleRng(b)`.
  - **Slot-aware gems & armor socketing (`items.ts`, `App.tsx`):** gave armor/shield/defence items 1–2 gem sockets and enabled socketing into any item with `sockets > 0`. Marked all 25 tiered gems (5 families × 5 quality tiers, combining upward via recipes) and all 9 special gems (`burning-coal`, `lump-of-coal`, `corrupted-crystal`, `badger-rune`, `hawk-rune`, `tiger-rune`, `elephant-rune`, `tim`, `wisp`) as `gem: true` with distinct **Weapon / Armor / Loose** effects (e.g. Ruby = weapon lifesteal / armor +healing % / loose periodic dmg+lifesteal; Topaz = weapon speed+stun / armor stun resist / loose Luck; Amethyst = weapon Nullify+Unhealing / armor Reflect / loose Unhealing).
  - **Expanded item sources & UI (`items.ts`, `BattleStatPlate.tsx`):** wired ~38 iconic weapons, armors, shields, potions, and accessories to grant Empower, Heat, Luck, Spikes, Vampirism, Blind, Reflect, Resist, Dodge, Stun, Stun Resist, Invulnerability, Nullify, Unhealing, and Heal Amp, and added inline-SVG status chips for every new status on battle stat plates.
- Verification: `npm.cmd run lint` (0 errors), `npm.cmd run build` (`tsc --noEmit && vite build`) ✓, headless combat & gem verification suite (incl. seeded replay determinism) ✓.
- Known issues / next: classes/subclasses and skills remain separate future systems.

### 2026-12-16 — 9×7 Bag Containers, Legendary/Godly Tiers + Round Odds, and Trade Offers
- Session/agent: main session.
- Files: `src/game/items.ts`, `src/App.tsx`, `src/index.css`, `CONTEXT.md`.
- Behaviour:
  - **9×7 Bag Board (`COLS=9, ROWS=7`, 63 tiles):** runs start with a fixed, unsellable 4×3 `starter-backpack` (12 tiles) centered on the board with the starter dagger inside. Items can only be placed on bag-covered tiles; all 27 bag defs are real containers (`isBag: true`) with distinct `bagEffect` bonuses (speed %, crit, damage, accuracy, poison, stamina discount/maxStamina, start Block/Mana, Regen per food, shop gold if filled) applied to items sitting inside them. Picking up/rotating a bag carries all items fully inside it (straddling items safely return to stash); Move Bags toggle lets players grab even 100%-full bags. Legacy bagless ghosts/presets/loadouts stay valid via `sanitizeLayout`.
  - **Legendary & Godly Rarities + Per-Round Shop Odds:** strongest epics and top recipe results promoted to `legendary` and `godly`. `SHOP_ODDS_BY_ROUND` / `shopOddsForRound` replaces fixed weights (Common 90%→20%, Epic unlocks r2, Legendary r4, Godly r6, all 20% by r12), shown live in the shop header, with a 20% early-round bag helper for rounds 1–4 when the player has ≤ 16 bag tiles.
  - **Trade Offers & Card Effects:** `Customer Card` upgrades 1 non-reserved shop slot's rarity by +1 tier on shop entry/reroll and adds +10% trade chance; `Platinum Customer Card` upgrades 2 slots and adds +25% trade chance; `Scale` adds +15% trade chance; new `Li'l Chestnut` (`lil-chestnut`) adds +40% trade chance and +1% trigger speed per gold of adjacent star items (cap +30%). Active Trade Offers appear in Truck-kun's Shop — drag (or click while holding) the wanted item onto the trade box to swap for a random item of the same or +1 rarity tier; rerolling cancels the offer.
- Verification: `npm.cmd run typecheck` (0 errors), `npm.cmd run lint` (0 errors), `npm.cmd run build` ✓, 16-check headless Node suite ✓.
- Known issues / next: classes/subclasses and skills remain separate future systems.

### 2026-12-16 — Pokemon-derived names replaced with creative originals; monster variants landed
- Session/agent: main session (renames); monster-pack agent reported separately above (§8n).
- Files: `src/game/items.js`, `CONTEXT.md`.
- Behaviour: user directive — no Pokemon names. All 21 Pokemon-derived display names from the §8m pass replaced with creative anime-flavoured originals (display only; ids/mechanics/assets unchanged): Ho-Oh→Suzaku, Raikou→Kaminari Ryu, Suicune→Mizuchi, Golem→Ganseki Colossus, Emolga→Acorn Marksman, Omanyte→Ryugonai Shell Totem, Latias→Meringue Wyrm, Oran Berry→Midnight Berries, Poffin→Moonberry Cupcake, Super Potion→Phoenixfire Elixir, Hyper Potion→Prismal Elixir, Max Potion→Archmage Draught, Murkrow→Midnight Karasu, Squirtle→Kame-kichi, Pachirisu→Risuko, Rattata→Nezumi, Meowth→Bakeneko Miko, Hoothoot→Mori no Fukuro, Ekans→Hebiko, Slaking→Kuuya the Sloth, Abomasnow→Yukihime Cub. Rule for future renames: genuine non-Pokemon anime/myth names or invented names, never Pokemon proper names.
- Verification: `npm.cmd run build` ✓; scan confirms 0 defs carry the 21 Pokemon names, all 125 weapon names unique, 434 defs intact ✓.
- Known issues / next: none.

### 2026-12-16 — Remaining-item anime renames: 21 weapons + 24 supports (§8m)
- Session/agent: subagent (remaining-item rename slice).
- Files: `src/game/items.js` (display `name` fields only, 45 defs), `README.md` (recipe-result and weapon-name lists), `CONTEXT.md`. `src/App.jsx` checked and needed no changes (no hardcoded old item names). Monster-roster sections untouched (concurrent agent).
- Behaviour: leftover generic/invented weapon names replaced with verified named anime/manga weapons matched by form (Toyako Bokuto, Kiba, Shibuki, Moon Stick, Cutie Moon Rod, Ho-Oh, Raikou, Suicune, Golem, Emolga, Shenron, Omanyte, Playful Cloud, Soul Gem, Doraemon, Latias, Monokuma, Heilig Pfeil, Shinso, Tessaiga, Tenseiga); 24 supports renamed where a genuine equivalent fits by effect/form (Oran Berry, Poffin, Super/Hyper/Max Potion, Book of Darkness, Moon Healing Escalation, Ice-Make: Lance, Rho Aias, Blue-Eyes White Dragon, Doraemon Pocket, and Pokemon/Naruto/Tensura/Dragon Quest pet companions). Core-12 names exact and unchanged; remaining invented/generic names kept with stated reasons in §8m. Ids/tags/mechanics/assets/prices/shapes unchanged, so saved ghosts unaffected.
- Verification: `npm.cmd run build` passes; 26-check headless Node suite passes (deleted after run): 434 defs, ids unchanged vs pre-edit snapshot, core-12 intact, all 125 weapon names unique and no duplicate display names roster-wide, zero emoji-range codepoints in items.js, 8 sampled renamed defs resolve by id, sanitizeLayout accepts a sample layout. Dev server on 5173 untouched.
- Known issues / next: supports kept generic by category with reasons in §8m (mineral gems, zodiac runes, descriptive armour, chess set, bag variants, potion strength variants beyond the three Pokemon tiers, coloured pet variants); frying-pan/food weapons, Pop, Fortuna's Hope and tool/torch weapons remain invented (no genuine named equivalent found — verified frying-pan search: Carmen's One Piece pan is unnamed).

### 2026-12-16 — Monster-pack roster expansion: 17 → 85 enemies, 70 new licence-verified sprites (§8n)
- Session/agent: subagent (monster-pack slice), integrating `monsters-packs.zip`.
- Files: `src/game/items.js` (MONSTER_ROSTER 17→85 at unchanged tier minRounds, makeMonster hpMult/dmgBonus flavour + pixelArt/archetype passthrough), `src/App.jsx` (EnemyAvatar pixelated rendering for pixelArt combatants only), `public/assets/enemies/` (70 new PNGs, 86 total, + README-license.txt Packs 4–6 appended, Packs 1–3 preserved), `README.md` (enemy section), `CONTEXT.md`.
- Behaviour: every tier band now rotates through several visual variants (slimes x7, goblins x7, wolves x5, knights x5, oni x4, bats/mushrooms/skeletons/spiders x3…) plus 20 genuinely new types the pack art clearly supports (jellyfish, wasp, rats, scorpion, basilisk, beetle, mimic, harpy, snakes, mummy, zombie, minos, gargoyle, golem, tengu, reaper, imp, wisp, gorgon, lich, cultist, eye, cockatrice, salamander, serpents, will-o-wisp, djinn). Orc-brute (Pixemith ogre idle frame) and oni (Malvasol S001_077) gaps filled — no monogram-only enemies remain. Tiny stat flavour only (hpMult 0.95–1.1, dmgBonus 0/+1); boss rounds still always Demon Lord, no off-cycle boss, no slimes at r17+.
- Packs/licences (read in-zip): TrulyMalicious Cute Monster Set #2 **CC-BY 4.0** SHIP (credit recorded in licence file + README; fairy.png unused — reads ally); Pixemith Free Monster Pack **CC0 1.0** SHIP (optional credit); Malvasol Pixel Monster RPG Asset Pack Lite commercial+modify SHIP (credit optional; backgrounds unused).
- Verification: `npm.cmd run build` ✓; 19-check headless Node suite ✓ all PASS (deleted after run): roster 17→85, unique ids, name/monogram/attack with zero emoji-range chars, all assets exist, all 86 PNGs licence-mapped, makeMonster(1) x200 = 7 distinct, makeMonster(17) never slime, rounds 10/20/30 always demon-lord, 434 defs untouched, sanitizeLayout ok, seeded determinism holds; dev server on 5173 untouched (no EBUSY restart; HTTP 200 for 7 sampled new PNGs + items.js).
- Known issues / next: pixel-art variants are tiny 16px sources upscaled x8 — at small avatar sizes they read chunky by design (pixelated rendering); ~970 unused Pixemith palette variants remain in the source zip if a future slice wants even wider rotation.

### 2026-12-16 — Live 1v1 plan written to LIVE_1V1_PLAN.md; feature paused
- Session/agent: main session (live-rooms agent cancelled at user instruction).
- Files: `LIVE_1V1_PLAN.md` (new), `CONTEXT.md`.
- Behaviour: no game/change behaviour. Plan captures the 15-round format (monsters, PvP at 4/8/12, Demon Lord race at 15), deterministic seeded-battle architecture, Supabase Realtime transport design, phased build steps, backend/env requirements, anti-cheat phases, open decisions, and acceptance criteria. Staged-but-unverified pieces on disk: `src/game/rng.js`, seeded battle plumbing in `battle.js`, pure protocol `src/game/liveMatch.js` (no transport/UI yet).
- Verification: `npm.cmd run build` ✓ with staged files present; §8l updated to PAUSED pointing at the plan.
- Known issues / next: resume only on user say-so, starting with verifying `liveMatch.js` (plan Step A).

### 2026-12-16 — Three.js particle trail replaces dashed SVG attack trail (§8k)
- Session/agent: subagent (particle-trail slice).
- Files: `src/components/TrailRenderer.jsx` (new), `src/game/effects.js` (TRAIL_COLORS + trailColorForElement + travelMsForSpeed + per-preset trailColor), `src/components/AttackEffects.jsx` (mounts TrailRenderer, SVG line fallback-only, shared travel helper), `src/index.css` (append-only `.trail-canvas`), `package.json`/`package-lock.json` (`three` ^0.187.0), `README.md`, `CONTEXT.md`. App.jsx and battle logic untouched.
- Behaviour: attacks now stream element-coloured Three.js particles from the projectile head (pooled 1500 additive points, ortho camera over the stage, procedural soft sprite) with an impact burst (crit bigger/brighter, blocked blue-grey, miss faint grey), replacing the plain dashed SVG line; particle life/travel scale with battle speed via the shared helper. Paused clears everything, reduced-motion keeps text impacts, and WebGL/import failure falls back to the SVG dashed line. Sprite projectiles/impacts, labels, floaters unchanged.
- Verification: `npm.cmd run build` passes (main 450.95 -> 459.48 kB, gzip 113.55 -> 117.16 kB; three code-split chunk 753.49 kB / gzip 192.67 kB loaded only in battle); 46-check headless Node suite passes (deleted after run): trail colours for all 7 preset elements + per-preset trailColor, travelMsForSpeed 360/180/120 at x1/x2/x4 (120ms floor), simulated battle (25 events, over) all carrying effectKind/effectElement with valid trail colours, zero >U+1F000 codepoints in touched src files; dev server on 5173 untouched (no restart, no EBUSY) and HTTP 200 for TrailRenderer.jsx, AttackEffects.jsx, App.jsx. No live-battle screenshot possible headlessly without interaction.
- Known issues / next: in-battle trail not visually verified in a browser (build + headless only); if WebGL perf is ever a concern on low-end devices, gate TrailRenderer behind a settings toggle.

### 2026-12-16 — Fallback-assets bundle replaces 40 generated fallbacks + wild-boar enemy sprite (§8j)
- Session/agent: subagent (fallback-hunt replacement slice).
- Files: `public/assets/items/` (40 PNGs replaced, `README-license.txt` GENERATED list trimmed 65 -> 25 + bundle audit/mapping section appended), `public/assets/enemies/wild-boar.png` (new) + its `README-license.txt`, `src/game/items.js` (wild-boar roster `asset` field only), `tools/crop-fallback-pack.py` (new), `FALLBACK_ITEMS.md` (regenerated, 25 rows), `README.md` (Frakassets CC BY attribution + counts), `CONTEXT.md`.
- Behaviour: 40 generated monogram tiles replaced with licence-verified cropped art at the same paths (6 puppies, 9 gooberts/slimes, hedgehogs, 4 eggs, 3 turtles, 2 frogs, 3 birds, rat, 3 collars, dragon-knight/nest, mage-hat, mecha-bat, spirit-bells, blueberries, rope); wild-boar enemy now renders its boar sprite instead of a monogram (orc-brute/oni still monograms). No def ids/names/mechanics changed. 25 generated fallbacks remain (mostly objects/mechanisms); rejected trials pandamonium/fedora kept generated after visual review.
- Verification: `npm.cmd run build` passes; 14-check headless Node suite passes (deleted after run): 434 defs/assets exist, GENERATED rows 25 = FALLBACK_ITEMS.md rows 25 (exact set match), all 40 replaced PNGs exist and hash-differ from the old tiles, zero emoji-range codepoints in items.js, all 434 item PNGs licence-mapped, boar asset+licence present; dev server on 5173 untouched (HTTP 200 for sampled new assets + boar + items.js; no EBUSY restart needed). Contact-sheet visual review of all 40 replacements.
- Known issues / next: 25 generated tiles remain (no licence-clean matches in this bundle for gear/cube/star-mechanism objects, sloth, squirrel, snake, owl); Slime Essentials shipped on its store-page licence (no in-zip licence file); do NOT re-run `tools/generate-fallback-icons.py` wholesale.

### 2026-12-16 — Prep layout: locked-viewport grid, per-column scroll, pinned battle button, mouse tooltip, drag-selection fix (§8j)
- Session/agent: subagent (prep layout slice).
- Files: `src/App.jsx`, `src/index.css`, `CONTEXT.md`. No game-logic changes (state, handlers, shop/battle/ghost/recipe behaviour identical); layout/CSS/positioning plus tooltip mouse-position state only.
- Behaviour: prep root is `h-[100dvh]` flex column (header and solid-bg footer `shrink-0` in flow, footer after main); main is `flex-1 min-h-0` with a single stretched row on lg and per-column internal `.panel-scroll`areas (main scrolls as one column below lg). Middle order: Bag grid, character card, held bar, Stash, synergies. All panels `rgba(23,16,46,.92)` + blur + 2px lavender border + 16px radius; bag cells dark >=.7 alpha with 1.5px cream borders and distinguishable valid/invalid/star/socket states. Start Battle / Next Round (`#battle-start-btn`) + hint + result banner pinned `shrink-0` at the bottom of Traveller's Kit. Tooltip anchors to the mouse on shop/stash/placed hover, flips/clamps inside the viewport (8px margins, pure `clampTooltipPos` helper), never overlaps the battle button, hidden while holding/dragging. Disabled prep buttons at 70-75% opacity, stash hint star-cream. While dragging, prep root gets a `dragging` class forcing `user-select: none`, native dragstart is prevented, and prep images are non-draggable — no blue text-selection highlight over the character area.
- Verification: `npm.cmd run build` passes; 20/20 headless Node checks pass (deleted after run): clamp helper corners/edges/centre at 1366x768, battle-button avoidance cases, 1920x1080 corner+avoid, small-viewport clamp, dragging-class/CSS hooks present, zero codepoints above U+1F000 in App.jsx/index.css. Headless Edge screenshots read and checked at 1366x768 (476,366 bytes: panels contain content, character card clear of grid, shop header icon/heading separated, Start Battle + hint fully visible without scrolling, footer strip below panels covering nothing; first Edge attempt hit the known named-pipe conflict, retry with a temp `--user-data-dir` profile succeeded — dev server on 5173 was up throughout and untouched) and 1920x1080 (1,099,069 bytes: all three shop cards, full middle stack incl. synergies, pinned battle button, aligned panel bottoms, no overlaps). Hover tooltip and live drag cannot be captured headlessly — verified by the Node helper checks + code inspection.
- Known issues / next: below lg the battle button is pinned within its (naturally sized) column while main scrolls; shop-card description lines can sit tight against the price tag on tall cards (pre-existing, cosmetic, unchanged by this pass).

### 2026-12-16 — Hover tooltip moved to bottom-right
- Session/agent: main session.
- Files: `src/index.css`, `CONTEXT.md`.
- Behaviour: prep item tooltip is now fixed to the bottom-right corner (was bottom-left) so it no longer sits over the bag/stash area while hovering items. No logic changes.
- Verification: `npm.cmd run build` ✓; both `.item-tooltip` rules in source updated and confirmed by grep ✓.

### 2026-12-16 — Menu pennants upgraded (gold layering, hanging pole, sway, fireflies)
- Session/agent: main session.
- Files: `src/App.jsx`, `src/index.css`, `CONTEXT.md`.
- Behaviour (menu only; no logic/routing/logo changes): Ghost Arena / Start Adventure buttons rebuilt as layered swallowtail pennants (gold outer clip-path layer + coloured inner cloth inset 5px with radial highlight, weave stripes and inset shadows), inline-SVG ghost and crossed-sword icons, chunky serif banner labels with outline/glow and small uppercase subtitles; Start Adventure is the larger primary pennant. A wooden pole with gold finials spans the top with rope + ring hangers at each pennant. CSS-only motion: offset idle sway (±1.5deg, 4s, transform-origin top), hover lift/brighten/gold glow, active scale-down, all disabled under prefers-reduced-motion. Atmosphere: 18 deterministic firefly dots drifting behind the UI, radial vignette, and a gentle gold centre glow behind logo/banners (the user's point list was truncated at "Add a gentle…" — interpreted as this glow).
- Verification: `npm.cmd run build` ✓; dev server serves updated App.jsx/CSS (banner-inner, MENU_FIREFLIES, bannerSway, reduced-motion all present) ✓. Headless screenshot re-capture blocked by Edge named-pipe conflict with the user's running browser.
- Known issues / next: none.

### 2026-12-16 — Animated battle attack effects from licence-audited sprite packs (§8i)
- Session/agent: subagent (battle-attack-effects slice).
- Files: `src/game/effects.js` (new, pure weapon->effect preset mapping), `src/components/AttackEffects.jsx` (new overlay), `src/game/battle.js` (weapon id/tags carried in makeSide; attack events gain effectKind/effectElement in sideTick), `src/game/items.js` (additive weapon id/tags passthrough in combatantFromPlaced), `src/App.jsx` (overlay block replaced by AttackEffects component; speed/pause/coordinate helpers passed in), `src/index.css` (append-only .fx-sprite/.attack-fx-impact + reduced-motion rule), `public/assets/effects/` (21 sheets + README-license.txt), `README.md`, `CONTEXT.md`.
- Behaviour: attacks fly as animated sprite projectiles (fireball/arcane/ice hue-shifted bolt/fire projectile) or the weapon icon (melee/ranged), with kind-coloured dashed trails, then burst at the target (slash arc, fire explosion, ice explosion, lightning bolt + shock spark, arcane circle, steel spark/ring, venom slash; crit = themed crit burst at larger scale, blocked = steel shield ring, miss = faded whiff). Small HIT/CRIT/BLOCKED/MISS label kept under bursts. Timing scales inversely with battle speed; paused/over clears effects; prefers-reduced-motion falls back to text impacts. DOM/CSS chosen over Three.js (DOM stage, 2D strips, existing coordinates; no new dependency).
- Verification: `npm.cmd run build` passes; 76-check headless Node suite passes (deleted after run): slash/fire(Ryujin Jakka, searing)/ice(frostbite, ice-dragon)/lightning(Vajra)/arcane(wand, staff)/ranged+fire(Agni Gandiva)/blunt/poison mappings, all 21 referenced sheets exist and are licence-mapped in README-license.txt, tags passthrough, two full headless battles terminate with every captured attack event carrying effectKind (+legacy fields intact), zero codepoints >U+1F000 in touched src files; dev server on 5173 untouched and HTTP 200 for App.jsx, AttackEffects.jsx and /assets/effects/fireball.png.
- Known issues / next: ice is a hue-rotated CC0 fire strip (no ice sheet in the audited packs); fire-melee weapons (searing pan) use the projectile fire preset at the UI layer; no browser visual pass was run (build + served-module checks only).

### 2026-12-16 — Licence-verified pack art replaces 185 generated fallbacks (§8g)
- Session/agent: subagent (fallback-art replacement slice, user-downloaded archives).
- Files: `public/assets/items/` (185 PNGs replaced, README-license.txt appended + GENERATED list trimmed to 65), `tools/replace-fallback-art.py` (new), `README.md` (art credits incl. CC BY attribution), `CONTEXT.md`.
- Behaviour: 185 of 250 generated monogram tiles replaced with cropped licence-verified art (78 weapons, 26 defence, 18 pets, 6 bags, 57 other supports); 65 generated defs remain (list in the licence file / §8g). Already-real Antahonist/CC0 art untouched; no def/name/mechanic changes. Packs used: Wuxia CC0 (37), Pixarts sample commercial (49), SpellFX commercial (28), Magical Girl CC BY 4.0 by Alex Kovacs (16, attribution recorded), Weapon Asset Pack (15), Medieval Props large (16), iguiw spellbooks (6), MedievalMore store-page commercial (5), In The Void store-page commercial (6), cs5475 CC0 effects (2), Suzana cats CC0 store field (2), Voidlune (1), LumioLab Ancient Arms (1), Mira Forge portals (1). Rejected: TheSquawkyRaven fantasy weapons (non-commercial only) and ssjin3 sorceress (no licence found); verified-unused: Zanipixels, Anokolisa, Free Potion Pack, Marginal pack (reasons in licence file).
- Verification: `npm.cmd run build` passed; 8-check headless Node suite passed (deleted): 434 defs/assets exist+valid PNG+<=256px, zero emoji-range codepoints in items.js, GENERATED rows 65 + pack rows 185 = 250 with no overlap, all 434 PNGs mapped in README-license.txt, no temp files; HTTP 200 for 8 sampled new assets on the untouched dev server (5173, never restarted). Visual contact-sheet review of all replacements; 6 weak matches reverted to generated tiles.
- Known issues / next: 65 generated tiles remain, mostly creature pets with no licence-clean animal art in the archives; do NOT re-run `tools/generate-fallback-icons.py` wholesale (it would overwrite the 185 pack icons) — regenerate single defs only if needed.

### 2026-12-16 — Wiki gold/shop economy replaces homebrew economy (§8h, research in §5)
- Session/agent: subagent (gold-shop-economy slice).
- Files: `src/game/items.js` (GOLD_BY_ROUND/goldForRound, rerollCostForCount, sale/sell ceil pricing, priceForSlot/resolveBuyPrice/hasFirstBuyFree, shopEnteredEffects, makeShop sale rolls, rerollShopSlots, carryReservedShop, 5 gold-item defs adapted), `src/App.jsx` (13g start, sell-only reroll at progressive cost, reserve toggle + SALE/RESERVED card states, round-only income + placed shop-entered effects in handleNextRound, stale win-bonus text removed), `README.md`, `CONTEXT.md`. No `asset` fields or `ItemIcon` touched (other agent's art slice in flight).
- Behaviour: wiki round-only gold (13,13,15,10,11,11,12,22,13,18,14,14,15,15,16,16,16,16; clamp 16 after r18), carry-over, NO interest/win bonus; reroll 1g x4 then 2g per round replacing sold slots only; reserve persists across rerolls/next round, buying clears it; 10% sales at ceil-half (sell = ceil-half too, sale items resell at purchase price); Placed Piggybank/Lucky Piggy +1g per shop entry, Box/Piggy of Riches generate gems, Bunch of Coins flat-sells 5g, Customer Card first purchase per round free (adaptation). Shop stays 3 slots, HP 30 flat, fixed tier weights.
- Verification: `npm.cmd run build` ✓; 28-check headless Node suite ✓ all PASS (deleted after run): gold table 1–18 + clamp, reroll 1,1,1,1,2,2, sale frequency 10.17% (12,000 slots), ceil rounding 5→3/9→5, reroll/carry reserve-safety, makeShop=3, first-buy-free, shop-entered effects, 434 defs, sanitizeLayout, kusanagi merge, emoji scan 0 in items.js/App.jsx; dev server 5173 untouched.
- Known issues / next: wiki per-round rarity odds, 5th shop slot, HP-by-round table, trade offers, Bag of Giving spend-all, Platinum/Chestnut gold-scaling and piggy max-HP effects all deferred (reasons in §5 gold subsection); reroll still sold-slots-only by user rule (wiki rerolls all unreserved slots).

### 2026-12-15 — Asset coverage complete (434/434 PNGs) + iconic anime weapon renames (§8f)
- Session/agent: subagent (asset-coverage + weapon-rename slice).
- Files: `src/game/items.js` (asset on all 434 defs, monogram icons, 90 weapon renames), `src/App.jsx` (ItemIcon on mini-boards + masked drag ghost), `public/assets/items/` (138 new CC0 PNGs, 250 generated PNGs, README-license.txt appended), `tools/generate-fallback-icons.py` (new), `README.md`, `CONTEXT.md`.
- Behaviour: every def now renders a real PNG icon in shop/stash/backpack/drag ghost/recipe book/battle projectiles/mini-boards; no def uses an emoji icon and `src/game/items.js` contains zero codepoints above U+1F000 (the `icon` monogram is only an unreachable fallback label). 90 non-core weapons renamed to verified named weapons (full old-to-new table in §8f); 23 weapons deliberately kept (invented food/tool/creature names and Thor's Hammer); the core 12 iconic names are unchanged. Def ids/tags/mechanics/saved ghosts unaffected.
- Packs/licences (read from in-zip licence files, quoted in README-license.txt): Kenney Food Kit, Board Game Icons, Game Icons + expansion (CC0); Pixemith Free Item Icon Pack by ArslanEren-Dev (CC0); Kettoman RPG Essentials sheet slices (CC0). game-icons.net (CC BY 3.0), the now-paid Riclmbr pack, and Kenney's unnamed Generic Items pack were investigated and not used (reasons recorded in the licence file). 250 generated fallbacks are reproducible via `tools/generate-fallback-icons.py` and marked GENERATED.
- Verification: `npm.cmd run build` passed; 22-check headless Node suite passed (deleted after run): 434 defs, all assets exist + valid PNG signatures, zero emoji-range codepoints, monogram-only icons, 125 unique weapon names, core 12 unchanged, 90 renames with no core duplicates, all 434 PNGs mapped in README-license.txt, sanitizeLayout/shop-sampling (2000 draws, 420 distinct, 0 recipeOnly)/kusanagi merge regressions, dev server on 5173 untouched and returning 200 for 8 sampled new assets.
- Known issues / next: generated-fallback art is intentionally simple tile+motif icons; swapping any of the 250 for licensed pack art later only needs the PNG replaced and its mapping row moved in README-license.txt. Mystletainn note: verified as a chainsaw (Is This a Zombie?), assigned to `chainsaw`.

### 2026-12-15 — Item parity expansion integrated live (434 defs, tier-first shop) (§8e)
- Session/agent: subagent (integration of the staged §8e expansion).
- Files: `src/game/items.js` (408 defs + 4 recipes merged, shop rework), `src/game/items-expansion.js` (deleted after merge — nothing imported it), `src/App.jsx` + `src/index.css` (`.icon-mono` badge), `public/assets/items/README-license.txt` (staged wording -> landed), `README.md`, `CONTEXT.md`.
- Behaviour: roster grows 26 -> 434 defs (original ids/order/`recipeOnly` flags preserved; no §8d roster/sprite regression). Shop draw is now tier-first (`SHOP_TIER_WEIGHTS` common 70/rare 25/epic 5/legendary 5 per slot, then uniform in tier; pool 278/101/46) instead of per-def weights that would flood commons at 434 defs; reroll/sell unchanged. Recipe Book gains eggscalibur (pan+carrot), pandamonium (pan+banana), blood-harvester (war-scythe+ruby), frostbite (spear+sapphire) — 9 recipes total, results `recipeOnly` and never shopped. Artless expansion defs render their 1–3 letter monogram as a small `.icon-mono` badge in shop/stash/placed/drag-ghost/projectile spots; asset `<img>` rendering untouched, no new emoji icons anywhere.
- Verification: `npm.cmd run build` ✓; 38-check headless Node suite ✓ all PASS (deleted after run): 434 defs + unique ids + original order first, 5000 `randomShopDef` samples (0 recipeOnly draws; tiers common 3503 / rare 1266 / epic 231 incl. expansion epics), sanitizeLayout old rect + L-mask halberd, all 46 asset paths on disk, zero emoji in new def name/icon/desc, eggscalibur + all 9 recipes canMerge/applyRecipe, sword synergy / stamina fizzle / poison no-decay / fatigue / monster-roster regressions. Dev server on 5173 left running untouched.
- Known issues / next: intended-legendary defs are recorded as epic (no `legendary`-rarity def exists; the tier weight is reserved); per-def shop odds are now dilute by design (common ≈0.25%/slot/def) — a future shop-fidelity pass (§9) could add per-round odds/reserve; new gems are loose-only until socketed-effect engine support lands; bags/pets remain plain grid items (no containers).

### 2026-12-15 — Tiered enemy roster (Slime to Demon Lord) + licensed enemy sprites (§8d)
- Session/agent: subagent `ses_d85c9b73affeFV012xGis9g6F8`.
- Files: `src/game/items.js`, `src/game/ghosts.js`, `src/App.jsx`, `public/assets/enemies/` (15 PNGs + README-license.txt), `README.md`, `CONTEXT.md`.
- Behaviour: flat random monster pick replaced by `MONSTER_ROSTER` tier bands (current+previous tier; r1 slimes to r19 ancient-dragon) with Demon Lord boss every 10th round (HP/damage boosted per cycle, name suffix from cycle 2); poison attack only on giant-spider/demon-lord. `EnemyAvatar` renders licence-verified PNGs (or a plain-text monogram badge — no emoji enemy icons in this slice) at the opponent preview card, battle-stage enemy character, and monster mini-board placeholder; ghosts gained the spectre sprite + "GH" monogram via `combatantFromPlaced` asset passthrough.
- Packs/licences (read from the zips' own licence files): TrulyMalicious Cute Monster Set #1 free version, CC-BY 4.0 (credit required, recorded in README-license.txt/README) — cave-bat, goblin, skeleton, giant-spider, dire-wolf, troll, dark-knight, young-dragon, dragon-whelp + ancient-dragon (hue-shift recolours), demon-lord, ghost. SpriteCanvas Free CC0 Fantasy Monster Sprites, CC0 1.0 — slime, pink-slime (recolour), mushroom (idle frame 0 sliced from sheets at documented cells). Gaps with monogram fallback: wild-boar, orc-brute, oni. Antahonist's newer chibi creature/villain packs are paid, so not used.
- Verification: `npm.cmd run build` ✓; 86-check headless Node suite ✓ all PASS (deleted after run) covering tier pools, boss rounds 10/20/30/40, no off-cycle demon-lord, no slimes at r17+, roster name/monogram/attack with zero emoji, asset existence + README mapping for every PNG, combatant shape, and stamina-fizzle / accuracy-0-miss / poison-no-decay regressions.
- Known issues / next: wild-boar/orc-brute/oni need a licence-clean sprite to replace their monogram badges; dragon tier sprites are recolours of one source dragon (acceptable placeholder progression); dev server on 5173 left running untouched.

### 2026-12-15 — Item/weapon parity expansion STAGED (408 defs, integration pending enemy agent)
- Session/agent: subagent (item expansion toward wiki parity).
- Files: `src/game/items-expansion.js` (new, staged only), `public/assets/items/` (30 new PNGs + README-license.txt expansion mapping), `README.md`, `CONTEXT.md`. NOT touched: `src/game/items.js`, `src/App.jsx` (concurrency guard, §8e).
- Behaviour: no live gameplay change. Staged file exports `NEW_ITEM_DEFS` (408 defs: 111 weapons with full stat blocks, 297 supports using buff/passive/triggers/scaling/gem mechanics only), `NEW_RECIPES` (4), `EXPANSION_RESEARCH`, `EXPANSION_RARITY_WEIGHT` (legendary mapped to epic weight 5). Research: original = 459 type-listings / 434 unique grid items (Accessory 117, Weapon 110, Pet 76, Bag 27, Food 20, Potion 18, Gemstone 14, Armor 13, Chess Piece 12, Spell 11, Shield 10, Helmet 9, Playing Card 8, Shoes 5, Book 5, Gloves 4); Skills 58 and classes excluded as separate systems; 26 existing + 408 staged = 434 parity total. 20 lowest-priority Accessory names omitted to hit exact parity (listed in staged file + §8e). Bags/pets/books/spells simplified to grid items (no containers); new gems loose-only pending socketed-effect engine support. Assets: same Antahonist pack re-downloaded (13,097,531 bytes, licence re-verified in-pack), 30 unused 128px PNGs extracted; other 378 defs use 1–3 letter monograms, zero emoji in any new def.
- Verification: `node --check src/game/items-expansion.js` ✓; 13-check headless suite ✓ ALL PASS (deleted): counts/target, id uniqueness vs existing 26, emoji scan, weapon stat blocks, mechanics presence, asset existence, NEW_RECIPES resolvability, in-memory merge then sanitizeLayout (old rect layout + new L-mask halberd) and shop pool (387 distinct new defs drawn in 4000, recipeOnly excluded). No build run — staged file is not imported by the app yet; dev server on 5173 left untouched.
- Known issues / next: INTEGRATION PENDING ENEMY AGENT (§8d still in flight at re-check). After it lands: append NEW_ITEM_DEFS to ITEM_DEFS, NEW_RECIPES to RECIPES, check monogram rendering in App.jsx/CSS, run `npm.cmd run build`. Shop dilution with 434 defs at current per-def weights needs a balance pass before going live.

### 2026-12-15 — Menu background is now the user's own photo (root file)
- Session/agent: main session.
- Files: `public/assets/menu-hut.png` (copy of the user's `Mystical Twilight Countryside Cottage.png` from the project root, original kept), `src/App.jsx`, `CONTEXT.md`.
- Behaviour: menu <img> now points at `/assets/menu-hut.png` (the user's original twilight hut photo) layered over the SVG fallback; SVG redraw remains only as the missing-file fallback. Note: saving that PNG into the project root while Vite was watching crashed the dev server (`EBUSY` watcher error) — server restarted afterwards.
- Verification: `npm.cmd run build` ✓; dev server restarted, `GET /assets/menu-hut.png` → 200 `image/png` 3,025,950 bytes ✓, root 200 ✓.
- Known issues / next: 3 MB PNG is heavy for web; consider compressing/resizing later.

### 2026-12-15 — Shop interior artwork is now the prep-phase backdrop
- Session/agent: main session.
- Files: `public/assets/shop-interior.png` (copy of the user's root `shop-interior.png`, original kept in root), `src/index.css`, `CONTEXT.md`.
- Behaviour: prep screen backdrop is now the user's generated shop interior (empty parchment table left-centre, empty shelves right, portal window centre) at full opacity under a light readability gradient; backpack grid is translucent parchment over the table area. Truck-kun banner, shelves, knight plate and all logic unchanged. Note: copying the PNG into `public/assets` while Vite watched it crashed the dev server twice (`EBUSY` on locked PNG writes) — restarted each time; prefer adding large PNGs before starting the server or accept a restart.
- Verification: `npm.cmd run build` ✓; restarted dev server serves `/assets/shop-interior.png` (200 image/png, 2,312,862 bytes) and updated CSS ✓.
- Known issues / next: backdrop alignment is approximate by viewport aspect (cover crop); compress the 2.3 MB PNG later.

### 2026-12-15 — Prep screen de-boxed into a scene backdrop
- Session/agent: main session.
- Files: `src/App.jsx`, `src/index.css`, `CONTEXT.md`.
- Behaviour: prep-phase panels are now transparent over a full-bleed backdrop (user hut photo at 30% under a dusk gradient, fixed); the backpack grid sits on a parchment/wood table surface. Shop shelves, Truck-kun banner, knight plate and all drag/shop logic are unchanged — only the boxed panel chrome was removed.
- Verification: `npm.cmd run build` ✓; dev CSS serves prep-scene ✓.
- Known issues / next: a true painted interior scene (furniture/background art behind everything, like the reference screenshot) would need a dedicated background illustration; layout is still a two-column arrangement by design for drag reliability and small screens.

### 2026-12-15 — Truck-kun shopkeeper + pink-haired knight player character
- Session/agent: main session.
- Files: `public/assets/knight.png` (copy of the user's root `Pink-Haired Anime Knight in Battle Stance.png`, original kept in root), `public/assets/truck-kun.png` (new), `public/assets/truck-license.txt` (new), `src/App.jsx`, `src/index.css`, `CONTEXT.md`.
- Behaviour: prep/shop phase restyled after the reference shop screenshot — wooden plank shop panel with shelf rows under items, Truck-kun (CC0 Pixor food truck, open serving hatch side profile, cropped from the 96px 8-sides sheet and upscaled 3x nearest-neighbour) as shopkeeper with speech bubble and a gold purse badge showing current gold; pink-haired knight artwork is now the player character in the prep character plate (name/class/gold/HP/stamina/wins) and the battle-stage player avatar (replacing the elf emoji). Supports-placed line is emoji-free text.
- Verification: `npm.cmd run build` ✓; dev server restarted after the root-PNG watcher crash (`EBUSY` on the knight file in root) and serves `/assets/knight.png` (200 image/png, 2,513,244 bytes) and `/assets/truck-kun.png` (200 image/png) ✓.
- Known issues / next: knight PNG is 2.5 MB — compress/resize later; root drop files can crash Vite's watcher while locked (keep dropped images in public/assets instead).

### 2026-12-15 — Explanations removed from screens; guide consolidated into top-right drawer
- Session/agent: main session.
- Files: `src/App.jsx`, `CONTEXT.md`.
- Behaviour: removed over-explanatory UI text (menu tagline, inline How-to-Play panel, Sekai Power explainer card, wins-to-next-rank caption, bag drag-hint and held star-pattern paragraphs, Traveller's Kit subtext, ghost-share note, recipe-drawer intro line; synergy empty text shortened to "No synergies yet."). All how-to content now lives in one concise Guide drawer opened from the top-right gear (menu) / Guide button (prep top bar), mutually exclusive with the Recipe Book drawer. No mechanics changed.
- Verification: `npm.cmd run build` ✓; dev server serves updated App.jsx ✓; zero remaining `showHelp` references ✓.
- Known issues / next: none.

### 2026-12-15 — Three-column prep layout fix (panel consistency, single scroll, contrast)
- Session/agent: main session.
- Files: `src/App.jsx`, `src/index.css`, `CONTEXT.md`.
- Behaviour: prep screen is now three real columns on `lg:grid-cols-[280px_minmax(420px,1fr)_minmax(360px,480px)]` (Shop / Bag / Traveller's Kit, each a `.panel-col` solid dark blurred panel); middle column stacks Bag grid → knight + stats → stash with clear spacing (no overlap); bag tile borders strengthened (1.5px, 65% cream); section-level nested scrolling removed — the main grid is the single scroll area (`flex-1 min-h-0 overflow-y-auto` inside the fixed-height flex column) and the footer is a normal-flow sibling below it; stash hint and supports text brightened, disabled buttons at 72% opacity for contrast; shop header truck icon is block-level with the title below it (no overlap). Shop cards tightened (min-height 116px, 44px icons, 48px truck) so all three fit at 768px height.
- Verification: `npm.cmd run build` ✓; headless Edge screenshots checked at 1366x768 (layout/panels/contrast correct; third shop card initially clipped) and 1920x1080 (clean: aligned panel bottoms, no overlaps, footer below panels) ✓. Re-capture at 1366 after tightening was blocked by Edge's named-pipe conflict with the user's running browser — arithmetic: ~70px saved on the shop column.
- Known issues / next: knight PNG has a baked checkerboard background (shows as a grey box) — key it out or replace later; backdrop alignment is approximate by aspect.

### 2026-12-15 — Compact top bar, 3-item shop, recipe drawer, no-scroll prep, full emoji purge
- Session/agent: main session.
- Files: `src/App.jsx`, `src/index.css`, `src/game/items.js`, `src/game/battle.js`, `src/game/ghosts.js`, `CONTEXT.md`.
- Behaviour: big prep header (title/subtitle/tagline/stat emojis/offline line) replaced by a compact top bar — SVG hearts for lives, round, gold coin, wins, and "Next enemy" with avatar (+ BOSS tag); Recipe Book moved out of the right column into a slide-in drawer toggled from the top bar; shop now carries **3 items** (`SHOP_SLOTS`) and reroll (1g) only replaces SOLD slots (button disabled until something is bought); prep screen is fixed to one viewport height (`h-[100dvh]`, columns scroll internally, no page scroll); WWM-style layout retained (far-left vertical shop column with corner price tags, dark bag tiles, stash chest, floating hover tooltip, knight under the bag). **Emojis purged from the entire webapp**: 89 emoji-range characters removed from App.jsx/battle.js/ghosts.js (scan of `src/` now 0); impact/miss/pause/speed controls are text (HIT/MISS/CRIT/BLOCKED, Play/Pause). Rule added to §10.8 forbidding emojis in all future work.
- Verification: emoji scan of `src/` = 0 ✓; `npm.cmd run build` ✓; dev server serving updated App.jsx/CSS ✓.
- Known issues / next: none for this slice; battle-stage page may still scroll on short viewports (stage is fixed-height by design).

### 2026-12-15 — User emblem logo in menu, Twilight Portal emblem removed, menu emojis stripped
- Session/agent: main session.
- Files: `public/assets/logo.png` (new, cropped from the user's root `Isekai Inventory_ Magical Treasure Emblem.png` — already transparent, alpha-cropped with PIL to 1600×580), `src/App.jsx`, `CONTEXT.md`. Deleted per user instruction: root `Isekai Inventory_ Twilight Portal Emblem.png`.
- Behaviour: menu title text replaced by the emblem artwork (<img> in <h1>); all emojis removed from the menu screen (gear button is now inline SVG, pack/floating decorations use item PNG assets, stats use text/CSS dots, guide text is emoji-free). Gameplay UI outside the menu unchanged in this pass.
- Verification: `npm.cmd run build` ✓; dev server root 200 and `/assets/logo.png` 200 image/png (1,288,201 bytes) ✓; Twilight file confirmed absent ✓; menu-region emoji scan clean ✓.
- Known issues / next: global "never use emojis" rule — remaining emoji fallbacks in gameplay UI are a separate sweep (enemy assets agent will use sprites/monograms for enemies).

### 2026-12-15 — Iconic anime weapon names + twilight menu backdrop
- Session/agent: main session.
- Files: `src/game/items.js`, `src/App.jsx`, `CONTEXT.md`.
- Behaviour: weapon DISPLAY names now use iconic named weapons from specific anime (ids/tags/mechanics unchanged): sword→Wado Ichimonji (One Piece), dagger→Rule Breaker (Fate), spear→Gae Bolg (Fate), club→Mjolnir, bow→Agni Gandiva (Fate/Arjuna), axe→Dragonslayer (Berserk), greatsword→Excalibur (Fate), wand→Fūin no Tsue (Cardcaptor Sakura), staff→Ruyi Jingu Bang, sword+whetstone result→Muramasa, axe+ruby result→Sandai Kitetsu, wand+crystal result→Ryūjin Jakka (Bleach's flame blade — its sealed form is a staff, matching the archstaff slot; this is the named fire blade instead of a generic "fire katana"). Pan/Searing Pan keep their joke names. Menu backdrop re-graded from the daytime version to the user's twilight reference: indigo sky, cyan portal moon top-right, purple clouds, sakura tree left, plum walls, lavender stones, warm golden thatch/path retained.
- Verification: `npm.cmd run build` ✓; dev server 200 ✓; node import lists all 14 weapon display names ✓.
- Known issues / next: names are homage references — revisit trademark exposure before any commercial release.

### 2026-12-15 — Menu backdrop redrawn after user reference image (thatched hut, daytime)
- Session/agent: main session (image generation still credential-blocked; the user's reference is a watermarked stock image, so the scene was redrawn as original SVG in the same composition rather than used directly).
- Files: `src/App.jsx`, `CONTEXT.md`.
- Behaviour: menu backdrop now matches the reference layout — bright blue sky with trailing clouds left (title side, darkened by the left gradient overlay), thatched-roof wooden hut with stone foundation on the right, dirt path from the door widening to the foreground, green meadow, trees both edges, distant hut/mountains centre. Supersedes the twilight-hut SVG's backdrop only; menu buttons/guide unchanged.
- Verification: `npm.cmd run build` ✓; dev server serves updated App.jsx (200) ✓.
- Known issues / next: replace with a raster image only if a licence-clean one is supplied/generated later.

### 2026-12-15 — Main menu with SVG anime hut backdrop
- Session/agent: main session (generated-image attempt failed: "Invalid credential" — fell back to a hand-drawn inline SVG scene, no external art).
- Files: `src/App.jsx`, `src/index.css`, `CONTEXT.md`.
- Behaviour: game now opens on a full-screen menu (Portal Twilight SVG hut scene: portal ring, sakura tree, lantern-lit hut, backpack by the door) with Start Adventure / Ghost Arena / How-to-Play guide; 🏠 Menu button in header (prep phase only) returns to it. Battle stage and all mechanics unchanged.
- Verification: `npm.cmd run build` ✓; dev server serves updated App.jsx (200, menu present) ✓.
- Known issues / next: replace the SVG backdrop with a licensed/generated raster hut image if generation credentials are fixed (keep palette + left-side title space); menu has no settings/continue states yet.

### 2026-12-15 — Rename to Isekai Inventory + Portal Twilight colour scheme
- Session/agent: subagent (rename + palette pass), verified in-session.
- Files: `index.html`, `src/App.jsx`, `src/index.css`, `README.md`, `COLOR_SCHEME.md`, `CONTEXT.md`.
- Behaviour: display title is now **Isekai Inventory — Pocket-Sekai Auto Battles** (page title, 🌀🎒 header + subtitle, footers keep the non-affiliation note; README/CONTEXT titles updated). Portal Twilight applied per `COLOR_SCHEME.md` §5/§7: `:root` tokens, rarity fills (Common `#D9D2C3`/Rare `#57B8FF`/Epic `#A06BFF`/Legendary `#FFC94D`/Godly portal gradient), violet panels + moon-lavender borders + star-cream text, twilight sky + portal-glow sun + `#241743`/`#17102E` hills, cream plates/red ribbon, semantic HP/stamina/guard bars + floater colours, night overlay toward `#0D0820`, sakura primary buttons. Def ids, tags, mechanics and saved ghost data (incl. `backpack-wars:*` keys) unchanged; §7 history, `REFRAME.md` and `legacy-vanilla/` untouched.
- Verification: `npm.cmd run build` ✓ (32 modules); dev server on 5173 left running — `Invoke-WebRequest` HTTP 200 for `/`, `/src/App.jsx`, `/src/index.css` with new title/tokens present and old hexes absent; grep of `src/` for `#241d33|#2e2442|#4a3a66|#17131f|#e9c877|#dcb96a|#c9a252` + amber/stone utilities → no matches.
- Known issues / next: fatigue floater uses a lighter dusk-violet tint (`#B3A1E6`, token `--fatigue: #5B4B8A` kept in `:root`) for readability on the dark sky; Guard numeric uses darker sky blue (`#1D6FA5`) on cream plates for AA. No automated browser visual test — prep/battle/night states spot-checked via served CSS/JS only.

### 2026-12-15 — REFRAME steps 2–6: trigger engine, mana/fullness/socketing/masks, recipes, readability, assets
- Session/agent: subagent (REFRAME roadmap implementation), verified in-session.
- Files: `src/game/items.js`, `src/game/battle.js`, `src/App.jsx`, `src/index.css`, `public/assets/items/` (16 PNGs + README-license.txt), `README.md`, `CONTEXT.md`.
- Behaviour: generic trigger dispatcher (onAttack/onHit/onCrit/onHeal/onEat/onPoisonTick/onTick/onBattleStart, chance + per-instance ICD, provenance logs); Mana wizard line (wand/crystal/spellbook/staff→archstaff), Fullness food line (+1/+1 Block per Food-effect firing, cap 20; Pan distinct-food scaling), real gem socketing (ruby/topaz/sapphire dual-mode + chips UI + sanitized), L/T shape masks, 5 recipes with pure `canMerge`/`applyRecipe` helpers + Recipe Book UI, star-pattern drag preview, loadout savestates (Ctrl+1–3/1–3). Assets: Antahonist 48 Chibi Weapons & Armor Icons (licence verified in-pack; commercial + ship-in-game, no attribution) — 16 defs use PNGs, rest emoji fallback.
- Verification: `npm.cmd run build` ✓ after each step; final build ✓ (dist includes public/assets/items/*); 51-check headless Node suite ✓ all PASS (deleted after run) covering trigger/ICD, miss gating, mana gain/spend, fullness, pan scaling, socket stats + sanitize round-trip/rejections, mask collision/rotation, recipes incl. catalyst, old-layout compat, prior fizzle/accuracy/poison/fatigue checks.
- Known issues / next: classes/bags/grid growth, shop reserve/sales/per-round tables deferred (§9.4–5); food/gem/pan defs still emoji (no suitable art in the licensed pack); no automated browser drag test (UI verified by build only).

### 2026-12-15 — Stats foundation + anime display naming
- Session/agent: subagent `ses_d85e86e6dffeEpn2GmSUOQ0DEY`, verified independently in main session.
- Files: `src/game/items.js`, `src/game/battle.js`, `src/App.jsx`, `src/index.css`, `README.md`, `CONTEXT.md`.
- Behaviour: weapon damage ranges + accuracy + stamina costs + sockets (display);
  stamina pool/fizzle, accuracy rolls (MISS events), crit resist, shield
  Block-chance, DR% last in the damage pipeline; buff/debuff stack containers
  (Carrot→Regen stacks; Empower/Heat/Luck/Spikes/Vampirism/Blind/Cold wired,
  sources pending Step 2); poison → 1/stack/2s no-decay; nightfall fatigue
  from 17s (90s safety cap); real Stamina bar + Guard label on plates; anime
  display names (ids stable: Sakura Blade, Shadow Fang, Azure Dragon Spear,
  Golem Crusher, Moonlit Artemis Bow, Oni Cleaver, Crimson Excalibur, Golden
  Banana, Sweet Mikan Carrot, Kami Sharpening Stone, Aegis Tower Shield,
  Akuma Ruby, Moonlight Elixir, Seirei Gem Aegis).
- Verification: agent's 47-check headless suite ✓ (deleted after run);
  independent re-verification: `npm.cmd run build` ✓ + 7-check headless test
  (stable ids, fields, synergy 3–5/poison, fizzle, acc-0 miss, poison
  no-decay, fatigue) all PASS (deleted after run).
- Known issues / next: sockets display-only; no item sources yet for most
  buff/debuff stacks; trigger engine (REFRAME Step 2) is next (§9.1).

### 2026-12-15 — Pointer drag-and-drop for items
- Session/agent: main session.
- Files: `src/App.jsx`, `CONTEXT.md` (README drag line still stale — fix opportunistically).
- Behaviour: drag from stash or placed items with cursor ghost + live
  green/red placement preview; invalid/outside drop returns to origin;
  plain click-to-place and keyboard activation preserved; `R` rotates mid-drag.
- Verification: `npm.cmd run build` ✓; dev server serves updated module ✓.
  No automated browser drag test (manual check requested from user).
- Known issues / next: star-pattern hover preview is still step 6 (§9.5).

### 2026-12-15 — REFRAME Step 1: tags, star patterns, potion fix
- Session/agent: subagent `ses_d85f1048dffegnUWovb3WDnvRu`, verified in main session.
- Files: `src/game/items.js`, `src/game/battle.js`, `src/App.jsx`, `README.md`.
- Behaviour: every def gained tags/star/affects; data-driven `weaponStats()`
  via `targetsForItem()` with per-pair dedup; supports resolved as self-auras
  by `resolveSupports()`; Healing Potion overheal → Block.
- Verification: build ✓; independent 8-check headless test ✓ (deleted).
- Known issues / next: periodic support timers remained interim until the
  stats-foundation regen change; full trigger engine is REFRAME Step 2.

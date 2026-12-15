# Isekai Inventory — Project Context for Agents

> **Read this file first.** It records what was built, decided, researched, and
> verified so far, in chronological/design order, so a fresh agent session does
> not need the conversation history. Companion docs: `REFRAME.md` (design
> reframing + roadmap), `README.md` (player-facing run/setup instructions —
> note it is slightly stale on drag-and-drop, this file is authoritative),
> `supabase/schema.sql` (database schema).
>
> Last updated: 2026-12-15. Project root: `E:\backpack-wars` (folder name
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
                      (per-instance ICDs), potion overheal fix, attack visual events,
                      floaters, flash tracking, pause/speed support
    ghosts.js         Ghost data layer: localStorage save/load + seeded
                      builds + optional Supabase REST (builds/matches)
supabase/schema.sql   Postgres schema: builds + matches, RLS demo policies
public/assets/items/  Item PNGs for ALL 434 defs (128px max): 46 Antahonist
                      48 Chibi Weapons & Armor Icons + 138 CC0-pack icons
                      (Kenney Food Kit / Board Game Icons / Game Icons and
                      expansion; Pixemith Free Item Icon Pack; Kettoman sheet
                      slices) + 250 generated fallbacks from
                      tools/generate-fallback-icons.py. README-license.txt
                      records every licence + the full file->def mapping.
tools/                generate-fallback-icons.py (regenerates the 250
                      generated fallback PNGs from items.js)
public/assets/enemies/ Licensed enemy PNGs (TrulyMalicious Cute Monster
                      Set #1 free, CC-BY 4.0; SpriteCanvas CC0 sheets sliced)
                      + README-license.txt (licence text + sheet coordinates
                      + file->enemyId mapping); roster enemies without an
                      `asset` (wild-boar, orc-brute, oni) use a monogram badge
legacy-vanilla/       FIRST version in pure JS (index.html/style.css/game.js)
                      kept for reference; do not extend it
REFRAME.md            Design document: expert reframing, findings, roadmap
README.md             Player-facing docs (run, Supabase setup, synergy rules)
CONTEXT.md            THIS FILE
```

## 4. How the game currently works (implemented & verified)

### Prep phase (shop / backpack)
- Start: 10 gold, round 1, 30 player HP (fixed, `PLAYER_MAX_HP`), 5 lives.
  Round income = 5 + interest (1g per full 10 held, max 3) + 1 on win.
- Shop: 4 slots, **tier-first** draw (`randomShopDef` + `SHOP_TIER_WEIGHTS`
  in items.js, §8e balance pass): pick a rarity tier with slot weights
  common 70 / rare 25 / epic 5 / legendary 5 (renormalised over tiers with
  defs; no def currently carries `legendary` — intended-legendary defs are
  recorded as epic), then a uniform random non-`recipeOnly` def of that
  tier. Per-def chance is tierWeight/tierCount (common pool 278, rare 101,
  epic 46), so odds no longer shift as the pool grows. Reroll 1g.
  Sale/reserve/shop-odds tables from the real game are NOT implemented yet.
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
now carry an `asset` PNG path** (§8f: 46 Antahonist + 138 CC0-pack icons + 250
generated fallbacks); the 10 formerly artless originals and all expansion defs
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
- **Attack visuals:** each weapon trigger emits an attack event; the UI flies
  the weapon icon from its exact item cell (measured via board/character
  refs) along a dashed trail into the opposing character, then shows a
  💥⚔️ slash impact (✨CRIT!), and the damage floater appears at the defender
  on impact. Monsters attack from their character (no backpack).
- Pause actually freezes ticking; speed multiplies sub-steps per tick.

### Opponents & ghosts (`src/game/ghosts.js`)
- Opponent modes: 🐉 random Monster (HP/damage scale with round,
  `makeMonster`) or 👻 random ghost build (Supabase row if configured, else
  seeded builds + your locally saved ghosts; validated via `sanitizeLayout`).
- **Tiered enemy roster (§8d):** `makeMonster(round)` picks from the current
  + previous tier band of `MONSTER_ROSTER` (r1 slimes … r19 ancient-dragon);
  rounds divisible by 10 are Demon Lord boss rounds (stronger each cycle).
  Enemies render via `EnemyAvatar`: licensed PNG when `asset` exists
  (`public/assets/enemies/`), plain-text monogram badge otherwise — no emoji
  enemy icons anywhere in this slice. Ghosts use the spectre sprite
  (`ghost.png`, CC-BY) with monogram "GH".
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
| Backpack | 63 tiles, irregular shapes, bags-as-containers | Fixed 6×4; irregular L-masks landed (§8b), bags/63 tiles not yet |
| Weapon stats | range + accuracy + stamina + sockets | ✅ range/accuracy/stamina/real socketing landed §8+§8b |
| Crit | 0% base, external sources, cap 100% | Ruby adjacency/socket +20%, def crit (Kusanagi/Cleaver), loose Sapphire +10% (cap 60%) + Crit Resist layer (Gem Aegis) |
| Poison | 1/stack/2s, no decay | ✅ aligned (2s, no decay, bypasses Block/DR) |
| Defense | block stacks + shield chance + DR% last + resists | ✅ Block stacks + shield Block-chance + DR%/CritResist + Fullness→Block; reflect/resist/dodge stacks not yet |
| Buffs/debuffs | full stack system | ✅ containers + pipeline + trigger-engine sources (Mana/Fullness/Cold live; Empower/Heat/Luck/Spikes/Vampirism/Blind wired, few item sources yet) |
| Economy | per-round gold/HP tables, reserve, sales | 10g→income+interest, flat 30 HP, 5 lives |
| Recipes/sockets/classes | central systems | ✅ recipes (9, `RECIPES` + pure helpers + book UI) and real socketing landed §8b, +4 expansion recipes §8e; classes/bags not built |
| Enemies/art | monster roster + sprites | ✅ tiered Slime→Demon Lord roster + boss rounds + 15 licensed PNGs landed §8d; wild-boar/orc-brute/oni still monogram-only (no verified sprite found). ✅ Item art complete §8f: all 434 defs have a PNG `asset` (46 Antahonist + 138 CC0 + 250 generated), zero emoji icons |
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

## 8g. In flight, NOT verified (2026-12-15): replace generated fallback art with licence-clean pack art
Subagent (fallback-art replacement slice). Scope: the 250 GENERATED monogram tiles in
`public/assets/items/` plus enemy gaps wild-boar/orc-brute/oni in `public/assets/enemies/`.
Research via agent-reach skill (Reddit channel, local CLI at
`~/.local/bin/agent-reach.exe`; no agent-reach MCP mounted in this session) plus named
stores (Kenney, itch.io, OpenGameArt, GameArt2D, game-icons.net, Unity Asset Store).
Nothing ships without its in-zip licence file read first. This note is replaced by a
landed summary + verification at the end of the slice.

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
5. **Shop fidelity:** 5 slots, reserve/lock, sales, rarity-by-round odds,
   per-round gold/HP tables. ✅ Loadout savestates (`Ctrl+1–3`/`1–3`) and
   ✅ star-pattern hover preview landed (§8b).
6. **Assets complete (§8f):** all 434 defs carry a real PNG `asset`
   (46 Antahonist + 138 licence-verified CC0 icons + 250 generated fallbacks
   from `tools/generate-fallback-icons.py`); no emoji icons remain; the
   `.icon-mono` badge is now only an unreachable fallback label. A matching
   licensed pack for the 250 generated defs remains a possible future polish
   (the licence/mapping record in `public/assets/items/README-license.txt`
   shows exactly which defs are generated).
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

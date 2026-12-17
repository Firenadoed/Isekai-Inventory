# Backpack Wars — Reframed Design

> What was asked for, in expert terms, mapped onto this codebase.
> Sources inspected: `src/game/items.js`, `src/game/battle.js`, `README.md`.

---

## 1. The request, reframed

### Original ask

> Take the free 2D anime weapon assets, make combinations out of them, and work out
> how to place them like *Backpack Battles* — so players can make unusual builds,
> while still being able to do a wizard build, a food-buff health build, a classic
> sword/katana build, and more fun builds.

### In expert terms

This is three design problems stacked together:

1. **Adjacency synergy** — where an item sits on the grid changes the strength of
   its neighbours. This is the *Backpack Battles* problem and the core of the game.
2. **Recipe / item combination** — two component items fuse into a new item with
   its own shape, pattern, and identity (katana + fire gem = flame katana).
3. **Build diversity / archetype design** — many named build families (wizard,
   food-health, katana…) must all stay viable and counterable, and players must be
   able to discover *emergent* builds nobody explicitly designed.

**The center of the design is #1.** Placement creates the builds; recipes and
triggers are mechanisms that make placement interesting.

### Rewritten one-liner

> Backpack Wars is a 2D **auto-battler** with a prep/battle loop: players buy
> anime-style weapon, food, and support items, then arrange them on a shaped
> grid where each item has a footprint and a **star-pattern adjacency** pattern.
> Items carry **tags** (Blade, Food, Arcane, Fire…) and split into **enablers,
> payoffs, and fuel**, so placement — not just ownership — creates the build.
> Combat resolves automatically through **cooldowns**, **procs/triggers**
> ("on crit", "when you eat", "on heal"), **auras**, **buffs and DoTs**, with
> internal cooldowns capping proc chains. Target archetypes: wizard (mana
> enablers feeding a spell payoff), food/health (Food aura + stacking buffs),
> classic katana (low cooldown + crit scaling). The design goal is **emergent
> gameplay**: simple, readable rules that let players discover unusual builds
> while grid shape and shop odds keep every archetype pivotable and counterable.

---

## 2. What already exists in this codebase

Current state (`src/game/items.js`, `src/game/battle.js`):

| Expert term | Current implementation |
|---|---|
| Auto-battler prep/battle loop | Shop → place on 6×4 grid → auto battle; 5 lives; round scaling |
| Async ghost PvP | Ghost builds saved to localStorage / Supabase; symmetrical combatant shape |
| Shape / packing constraint | Rectangular `w×h` footprints, rotation (`dimsOf`, `canPlace`) |
| Adjacency synergy | **Any** orthogonally touching cell counts (`adjacentItems`: items.js:64–73) |
| Cooldown | Per-weapon timer in the 0.1s tick engine (`battle.js:77–88`) |
| Crit | Ruby adjacency → +20% crit per ruby, capped 60%, ×2 damage (`items.js:85`) |
| Buff / status effect + DoT | Poison stacks tick every 1s and decay (`battle.js:64–67, 133–146`) |
| Block | Shield / Gem Aegis grant a block pool that absorbs damage first |
| Rarity economy | Weights are per-*def* (common 70 / rare 25 / epic 5), so with 6 common, 6 rare, 2 epic defs a shop slot is ~72% common / ~26% rare / ~1.7% epic (10/580); reroll 1g; sell at half price |

14 items today: 7 weapons (Wooden Sword, Dagger, Spear, War Hammer, Hunter Bow,
Battle Axe, Greatsword) and 7 supports (Banana, Carrot, Whetstone, Tower Shield,
Ruby, Healing Potion, Gem Aegis). Icons are emoji; there are no recipes, tags,
classes, or mana.

### Critical findings

1. **Supports mostly ignore placement.** Shield, Carrot, Potion, and Gem Aegis
   block/healing are counted *globally* by `countDef` (`items.js:139–144`) and
   fired by hardcoded timers (`battle.js:90–99`). Only Whetstone, Ruby, Gem Aegis
   (+1 dmg to adjacent weapons — its block is still global), and Banana (poison)
   actually use adjacency. Half the grid decisions currently don't matter — the
   opposite of the Backpack Battles feel.
2. **Adjacency is blanket, not a star pattern.** Any touching cell qualifies, for
   every item, in every direction. There is no per-item pattern and no target-type
   rule (e.g. "affects adjacent *weapons* only"). Counting is per adjacent *item*,
   not per touching cell: `adjacentItems` collects neighbour cells into a set and
   returns each neighbouring item once, so a 2×2 item touching a weapon along two
   cells still counts once (`items.js:64–73`). Any star-pattern successor must
   preserve this de-duplication explicitly.
3. **Healing Potion does nothing.** It "heals 8 HP at battle start"
   (`battle.js:114–121`), but HP starts at max, so the heal clamps to 0. A
   start-of-battle heal needs overheal-as-block or a delayed/HP-threshold trigger.
4. **No tags, so no archetypes.** Items have only `type: weapon | support`.
   Wizard / food / katana builds cannot be expressed because nothing can target
   "Food items" or "Arcane items" yet.
5. **No triggers besides timers.** "When you eat / crit / heal / poison ticks"
   has nowhere to live. `battle.js` knows only cooldown expiry and three
   hardcoded support timers.
6. **No recipes, sockets, or non-rectangular shapes.** Nothing combines; gems
   can't be socketed into weapons; every footprint is a rectangle.

---

## 3. The placement system (how items go in the backpack)

### Grid and shapes

- Keep the 6×4 grid to start; grow it later with **bag expansions** (buying a bag
  unlocks tiles — placement space itself becomes a shop decision).
- Items keep rectangular footprints for v1, then add L/T shapes. Shape is a real
  cost: a greatsword that bends around other items trades space for power.
- Rotation matters because **star patterns rotate with the item**. Note there is
  no separate "facing": current rotation is a single boolean (`rot`) swapping
  width/height (`dimsOf`, `items.js:29`). Directional patterns (e.g. "the row in
  front") therefore have no defined direction until a facing/orientation field is
  added — define patterns relative to `rot` state, or only use symmetric patterns
  (plus, ring) in v1.

### Star patterns (adjacency, done properly)

Each item defines:

- `star`: which relative squares its effect can reach (e.g. plus-sign, row,
  column, ring, forward-only cone).
- `affects`: which target types those squares must contain — `weapon`, `food`,
  `blade`, `arcane`, `gem`, `empty`, etc. A square can be in range while its item
  is *not* a valid target.

Examples:

| Item | Star pattern | Affects | Effect |
|---|---|---|---|
| Whetstone | Plus (adjacent) | weapons | +2 damage to those weapons |
| Ruby (socketed) | — (inside weapon) | host weapon | +1 dmg, +20% crit chance (×2) |
| Campfire (aura, proposed) | Ring (8 surrounding squares) | food | Adjacent Food items' cooldown-based effects fire 2× as often — *requires the §7 trigger engine; current Food items (Banana, Carrot) have no activation cooldown to accelerate, Banana is passive adjacency and Carrot is a global timer* |
| Pan (proposed) | Plus (adjacent) | food | +1 damage per *distinct* adjacent Food item, resolved at battle start (no facing needed) |
| Spear (existing weapon) | — | — | Not a pattern source: it is a weapon that *receives* patterns from adjacent supports. Its 1×3 footprint and 1.6s cooldown already fit the slow-heavy niche |

### Enablers, payoffs, fuel

Every archetype is built from three roles (the deck-building vocabulary,
applied spatially):

- **Enabler** — creates a condition: generates mana, applies poison, cooks food,
  stacks a buff.
- **Payoff** — cashes the condition in: spells that spend mana, heals that scale
  with Fullness stacks, crits that refund cooldown.
- **Fuel** — the repeatable thing the enabler consumes/produces: food items to
  eat, hits to proc on, poison ticks.

A build with no payoff is useless; a payoff with no enabler never fires. Shop
design must keep all three roles obtainable so players can pivot mid-run.

### Sockets

Gems (Ruby, Topaz, Sapphire) have two modes:

- **Loose in backpack** — small global effect (e.g. +stamina/regen).
- **Socketed into a weapon/support** — strong effect on that host only
  (Ruby: +crit to host; Topaz: −cooldown to host).

This gives players a second placement decision *inside* placement.

---

## 4. Combinations (recipes)

A **recipe** fuses two (occasionally three) components into a new item with its
own def: footprint, star pattern, tags, effects. Both components must stay
findable in the shop at rates that make the recipe a *plan*, not a lottery.

Starter recipe ideas using the planned anime asset set. **Katana, Pan, Scythe,
Wand, Crystal, Fire/Ice Gems, and Poison Vial are proposed new defs — none exist
in `items.js` today** (current weapons: sword, dagger, spear, war hammer, bow,
axe, greatsword):

| Components | Result | Why it's fun |
|---|---|---|
| Katana + Fire Gem | Flame Katana | On-hit burn DoT; Fire tag joins Blade archetypes |
| Katana + Ice Gem | Frost Katana | On-crit slow; enables crit→control builds |
| Pan + Fire Gem | Searing Pan | Food aura becomes Fire aura: cooked food also burns |
| Scythe + Poison Vial | Reaper Scythe | Harvests mana/heal on every poison tick (proc chain, capped) |
| Wand + Crystal | Archstaff | Wizard payoff: spells proc bigger, cost more mana |
| Banana + Carrot | Fruit Platter | Double food enabler; feeds both poison and heal triggers |
| Greatsword + Ruby | Crimson Greatsword | Slow, huge crits. (One Ruby as a *recipe component* — distinct from socketing Rubies into the result afterwards; don't consume two Rubies for the merge or the recipe becomes a shop lottery ticket) |

Anti-frustration rules:

- Recipes are **shown in a recipe book**; discovering one is never a hidden merge.
- Merging is reversible only via selling (keeps the decision weighty), but
  components should be common enough that pivoting isn't punished too hard.
- Every recipe result keeps at least one component's tag, so it can still feed
  the archetype it came from — recipes *extend* builds, they don't replace them.

---

## 5. The builds (archetypes)

### 5.1 Wizard — mana enabler → spell payoff

- **Enablers:** Crystal (generates mana on a timer), Wand (mana on hit),
  Spellbook (adjacent Arcane items generate +mana).
- **Payoff:** Staff / Archstaff — when mana ≥ 3, cast a bolt (proc) whose
  damage scales with mana spent; internal cooldown prevents machine-gun loops.
- **Fuel:** any repeatable trigger event (hits, crits, poison ticks).
- **Weakness:** slow ramp — burst it before the first cast, and the mana
  enablers take grid space that isn't dealing damage. (Player HP is a fixed
  30 for everyone today — `PLAYER_MAX_HP`, `items.js:6` — so "low base HP"
  would need a class system that doesn't exist yet; don't promise it.)

### 5.2 Food-buff health build — eat → buff → overheal

- **Enablers:** Banana (poison on hit), Carrot (periodic heal — currently a
  global timer, becomes placement-based under §7 step 1), Campfire aura
  (accelerates adjacent Food effects once the trigger engine gives Food items
  cooldowns of their own), Pan (counts distinct adjacent Food).
- **Payoff:** items that scale with **Fullness** stacks — defined precisely as
  +1 stack each time a Food item's battle effect fires (Banana poisons,
  Carrot heals; there is no inventory "eating" outside battle today), granting
  +block per stack (capped); a payoff weapon deals bonus damage per stack.
  Max-HP growth is *not* used: nothing in the current engine modifies max HP
  mid-battle, and `heal()` clamps to it.
- **Fuel:** the Food items themselves, via their periodic effects.
- **Weakness:** needs setup time and grid space in the middle of the pack;
  vulnerable to burst and to anti-heal/poison-cleanse effects.
- **Bug to fix first:** Healing Potion must overheal into block or trigger at
  an HP threshold, or it stays a dead item.

### 5.3 Classic katana — fast cooldown, crit scaling

- **Enablers:** Ruby/Topaz socketed into the katana (+crit, −cooldown),
  Whetstone adjacent (+damage).
- **Payoff:** "on crit, reduce this weapon's cooldown by 0.2s" — crit builds
  literally attack faster the luckier they get, capped by an internal cooldown.
- **Fuel:** hits. Fast cooldown = many rolls = reliable procs.
- **Weakness:** low per-hit damage; block actually walls it; whiffed crits stall.

### 5.4 Unusual / emergent builds (the goal, not a feature list)

These fall out of the rules if triggers, tags, and auras interact freely:

- **Reaper's harvest:** Scythe + poison enablers — every poison tick is a
  "harvest" trigger that refunds mana/cooldown (capped by internal cooldown).
- **Fire cooking:** Searing Pan recipe turns a food build into a burn build.
- **Healer-fencer:** katana with "on heal, attack" proc next to a carrot —
  a defensive item feeding an offensive weapon.
- **Empty-slot monk:** an item whose star pattern *counts empty squares* —
  rewards deliberately sparse layouts, inverting normal packing instincts.

Emergence needs a safety valve: proc chains get **internal cooldowns or
per-source caps**, or the first unusual build discovered becomes the only build.

---

## 6. Asset plan (free 2D anime weapons)

Swap emoji `icon: "🗡️"` for image paths; grid/battle code doesn't care. Decide
per item whether the art is a **grid icon** (inventory, readable at 16–64px) or a
**held-weapon sprite** — they are different crops from the same source packs.

Shortlist from the earlier search:

- **48 Chibi Weapons & Armor Icons** (itch.io, Antahonist) — flat cel-shaded
  anime/chibi icons incl. katana, war scythe, dual daggers; free, commercial OK,
  no credit required. Best default icon set.
- **2D Fantasy Weapon Sprites – 25 Pack** (itch.io, Polyy.AI) — CC0; katana,
  claymore, reaper's scythe, crystal greatsword at 48/64/96px, 30 rotations.
  Best if weapons need rotated/held sprites.
- **Loot Weapons 16×16** (itch.io, PikselKisin) — name-your-price tier;
  credit required for commercial use.
- **OpenGameArt CC0 Weapons / CC0 Sword Icons** — safest license type (CC0, no
  attribution). *Contents unverified at audit time (publisher site blocked the
  fetch) — confirm the exact files and licence per asset on opengameart.org
  before downloading; do not ship on the strength of this bullet.*

License boundary: generic types (katana, scythe, greatsword) are safe; exact
copies of a specific anime's weapon design are not shippable commercially.

---

## 7. Implementation roadmap for this codebase

In dependency order — each step keeps the current 14 items working:

1. **Tags + star patterns in `items.js`.** Add `tags[]`, `star[]`, `affects` to
   each def. Rewrite `weaponStats()` to be data-driven (no hardcoded
   `count("whetstone")` etc.). Supports stop being global: shield/carrot/potion
   become placed items whose effects come from their own pattern/aura squares.
2. **Trigger engine in `battle.js`.** Replace the three hardcoded support timers
   with a generic dispatcher: `onTick`, `onHit`, `onCrit`, `onHeal`, `onEat`,
   `onPoisonTick`, each effect carrying `chance` + `internalCooldown`.
   `combatantFromPlaced()` resolves stars/adjacency once at battle start.
   Fix Healing Potion (overheal → block).
3. **New primitives:** mana resource + spell payoff items (wizard), Fullness
   stacks (food build), socketed gems, then L-shaped footprints. L/T shapes are
   **not** a data-only change: `cellsOf`/`canPlace`/`dimsOf` (`items.js:29–49`)
   and the grid rendering all assume filled rectangles, so footprints need a
   shape-mask representation (list of occupied cells) refactored through
   placement, collisions, `sanitizeLayout`, and the UI before any bent item ships.
4. **Recipes:** `RECIPES` table, merge action in the shop UI, recipe book.
   Components drawn from existing defs first (e.g. sword + ruby).
5. **Assets:** replace emoji with the chosen pack's PNGs; keep emoji as fallback.
6. **Balance/readability pass:** star-pattern preview while dragging,
   per-item "why did this proc" battle log lines, internal-cooldown caps on
   every chain, shop weights tuned so recipes/archetypes are pivotable.

## 8. What to care about (things not in the original ask)

- **Proc-chain caps** — uncapped on-hit → on-heal → on-attack loops are how
  these systems break. Internal cooldowns everywhere.
- **Shop odds & pivoting** — a recipe whose parts never co-appear is dead
  content. Players must be able to abandon wizard mid-run for katana.
- **Readability** — if players can't see the star pattern, aura radius, and
  which item procced what, unusual builds feel like bugs, not discoveries.
  Drag previews and a clear battle log are core features, not polish.
- **Counterplay** — every archetype needs a visible weakness (wizard ramps
  slowly, food needs space/time, katana hates block). Async PvP dies the
  moment one build auto-wins against everything.
- **Grid growth** — fixed 6×4 will strangle bigger archetypes; bag/expansion
  purchases turn space into an economy decision (already listed in README v2).

---

## 9. Audit corrections applied

Verified claim-by-claim against `items.js`/`battle.js` (red-team pass); the
following earlier claims were wrong or undefined and are fixed above:

- **Rarity odds** are per-def weights, not pool percentages: epic ≈ 1.7% per
  shop slot (2 epic defs × 5 / 580 total), not 5%.
- **Adjacency counting** is per neighbouring *item* (de-duplicated via a cell
  set), not per touching cell — multi-cell items don't double-count.
- **Pan "row in front"** assumed a facing items don't have (`rot` is only a
  w/h swap). Pan is now plus-pattern, battle-start resolution.
- **Campfire "cooks 2× faster"** assumed Food cooldowns that don't exist yet;
  now explicitly gated on the trigger engine.
- **Spear star-pattern row** was meaningless (a weapon *receiving* support
  patterns, not emitting one) — rewritten.
- **Wizard "low base HP"** assumed a class/HP-modifier system that doesn't
  exist (fixed 30 HP); replaced with ramp + space costs.
- **Fullness via "max HP"** assumed mid-battle max-HP changes the engine can't
  do (`heal()` clamps); now block-based, stacks defined as Food-effect firings.
- **Crimson Greatsword recipe** consumed Ruby ×2, clashing with the socket
  model and shop odds; now one Ruby as component.
- **OpenGameArt contents** ("includes katana") were unverified — publisher site
  blocked the fetch — now flagged to confirm per-asset before use.
- **L-shaped footprints** were listed as a simple step; they actually require
  replacing the rectangle assumption in `cellsOf`/`canPlace`/`sanitizeLayout`
  and the grid UI.

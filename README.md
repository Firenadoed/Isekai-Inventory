#  Isekai Inventory — Pocket-Sekai Auto Battles

**Pocket-Sekai Auto Battles.** A browser auto-battler inspired by Backpack
Battles/Wars-style games, now with **async ghost multiplayer**: save your
backpack as a ghost build, then battle other players' ghosts anytime — no
live server needed. (Display rename only — item def ids and saved ghost
builds are unchanged.)

**Theme — Portal Twilight:** another-world twilight sky (deep indigo/violet),
glowing portal magic (rift cyan + sakura), star-gold highlights and warm
star-cream parchment UI. Full palette in `COLOR_SCHEME.md`; tokens live in
`:root` in `src/index.css`.

## Tech stack

- **React 19 + Vite** — component UI (shop, backpack grid, battle panel)
- **Tailwind CSS v4** — utility styling
- **Supabase (Postgres)** — optional free backend for ghost builds + match results
  - Works fully offline with localStorage ghosts + seeded opponents when no keys are set

## How to play

1. **Shop** — you start with 13 gold and a Rule Breaker dagger already placed
   in your bag (every new run; Bare Hands only if you remove it). Each round
   you receive gold by round
   (r1 13, r2 13, r3 15, r4 10, r5 11, r6 11, r7 12, r8 22, r9 13, r10 18,
   r11-12 14, r13-14 15, r15-18 16; capped at 16 after r18). Unspent gold
   carries over; there is no interest and no win bonus. The shop offers 3
   items (the original game offers 5): click Reserve on a card to lock it
   through rerolls and into the next round (buying clears the reserve), and
   about 1 in 10 items is on Sale at half price rounded up (the original
   price is struck through). Reroll replaces every non-reserved slot (sold
   slots refill, unwanted unsold items are replaced — Reserve is how you keep
   a liked item): 1g for the first four rerolls of a round, then 2g.
2. **Backpack** — click a stash item to pick it up, click a highlighted cell to
   place it on the 6×4 grid. Items come in varied footprints — 1×1 dominoes,
   1×3 lines, solid 2×2 blocks (shields/heavy weapons), L-trominoes and a few
   big 2×3/3×2 pieces — so shapes interlock creatively. Hold an item and
   rotate it into any of its 4 orientations (`R` clockwise, `Shift+R`/`Q`
   counter-clockwise, right-click also rotates; `Esc` puts it back). Click a placed
   item to move it; sell the held item for half its price rounded up
   (e.g. a 5g item sells for 3g). Bunch of Coins is the exception: it always
   sells for a flat 5g.
3. **Synergies** — adjacency matters:
   -  Kami Sharpening Stone: adjacent weapons +2 damage (to the whole damage range)
   -  Akuma Ruby: adjacent weapons +1 damage, 20% Crit ·  Seirei Gem Aegis: +1 dmg, Block, Damage Reduction
   -  Golden Banana: adjacent weapons inflict 1 Poison per hit
   -  Aegis Tower Shield: periodic Block + Block chance ·  Sweet Mikan Carrot: Regen ·  Moonlight Elixir: heal at start
4. **Socket gems** — hold a gem ( Ruby,  Topaz,  Sapphire) and drop/click
   it onto a placed weapon with a free  socket to socket it (host-only
   effects; click a socketed chip's  to unsocket back to the stash). Loose
   gems also work as backpack supports (see below).
5. **Recipes** — when every piece of a recipe is placed on your board, the
   game asks if you want to combine now; answer **Later** and merge whenever
   you like from the Recipe Book (top bar, badged with the number of recipes
   you can currently merge). Merging consumes components you own
   (stash + backpack) and lands the result in your stash. Catalysts are shown
   but kept.
6. **Battle** — pick a ** Monster** or a ** Random ghost build**, then Start
   Battle and watch your build fight. Win rounds to climb; lose and you lose a
   life (5 lives). Enemy HP/damage scale per round. Attacks are animated per
   weapon kind (slash arcs, fireballs, ice shards, lightning bolts, arcane
   bolts, blunt rings, poison slashes, themed crit bursts, shield-ring blocks
   and whiffed misses) over the existing item-to-target flight path, now with
   a glowing Three.js particle trail streaming from each projectile (element
   coloured, with a burst on impact: bigger on crits, blue-grey on blocks,
   faint grey on misses) instead of a plain dashed line; if WebGL is
   unavailable the dashed line returns as the fallback. Speed
   (x1/x2/x4) scales the animation timing, pause clears it, and reduced-motion
   settings fall back to plain HIT/MISS text.

**Enemy progression (Slime → Demon Lord).** Monsters are drawn from a
round-tiered roster (`MONSTER_ROSTER` in `src/game/items.js`, 85 entries):
the pool is the current tier band plus the previous one, so early enemies
rotate out as you climb — r1 slimes · r3 bats/mushrooms · r5 goblins ·
r6 Wild Boar/Horned Rabbit · r7 undead · r8 spiders/scorpions/beetles/mimics ·
r9 wolves/snakes · r10 Orc Brute (normal pool) · r11 Troll/Minos/Golem ·
r12 Oni band · r14 knights/elites · r15 Dragon Whelp/serpents ·
r17 Young Dragon/spirits · r19 Ancient Dragon/Djinn. Since the monster-pack
expansion each archetype carries several visual variants (slimes in seven
forms/colours, four oni, four flame wolves, five knights, seven goblins…)
and the pack art also added genuinely new types (jellyfish, wasp, scorpion,
basilisk, beetle, mimic, harpy, snake, mummy, zombie, tengu, reaper, imp,
cultist, floating eye, lich, gorgon, cockatrice, salamander, serpent,
will-o-wisp), so the same round rarely shows the same face twice. Variants
carry only small stat flavour (HP x0.95–1.1, damage +/-1 at most) inside
their tier's existing bands. Every round divisible by 10 (10, 20, 30, …) is
a **Demon Lord boss round** instead — tougher HP/damage each cycle (named
"Demon Lord 2", "Demon Lord 3", … from the second cycle on), with a poison
Flame Breath. Ghost opponents show a spectre sprite. Every roster enemy now
has a licence-verified sprite (the monogram remains only as a text fallback
if rendering ever fails), pixel-art sprites render pixelated, painted ones
smooth. See `public/assets/enemies/README-license.txt` for the exact
licences (CC0 SpriteCanvas + Pixemith, CC-BY TrulyMalicious — enemy sprites
by TrulyMalicious, trulymalicious.itch.io, CC-BY 4.0 — Pixel Farm Animals by
reodesuxz for Wild Boar, and Malvasol Works pixel monsters, commercial use
with credit optional) and the full file→enemy mapping.
7. **Loadouts** — `Ctrl+1/2/3` saves your placed+stash, `1/2/3` reloads it.
5. **Share your build** — click *Save ghost* to publish your exact backpack for
   others to fight.

## Placement & synergies

Every item def in `src/game/items.js` carries:

- **`tags`** — e.g. weapons are `weapon` + `blade`/`heavy`/`ranged`, Banana and
  Carrot are `food`, Ruby and Gem Aegis are `gem`, Shield/Gem Aegis are
  `defence`, Potion is `consumable`. (Shown on shop/stash cards.)
- **`star`** — a symmetric star pattern expanded from every occupied cell of
  the item: `plus` (4 orthogonal neighbours), `ring` (8 surrounding squares),
  or `self` (the item's own cells). While you hold/drag an item, the grid
  previews its pattern: **teal** squares contain a valid target for its
  effect, **purple** squares are in range but not a valid target (distinct
  from the green/red placement-validity colours on the footprint itself).
- **Footprints** are shape masks now: a def may carry `mask: [[dx,dy],…]`
  (e.g. the Pan and Kusanagi are L-shaped); defs without one use the full
  `w×h` rectangle, so old builds are unchanged. `R` rotates the mask 90°.
- **`affects`** — target specifiers a pattern square must contain (`weapon`,
  a tag, …) for the effect to apply; in-range items that aren't valid targets
  get nothing. A 2×2 source touching a weapon along two cells still buffs it
  **once** (de-duplication is per source→target pair).

Neighbour buffs are data-driven: support defs carry a `buff` descriptor
(`{ damage: 2 }`, `{ poison: 1 }`, `{ damage: 1, crit: 0.2 }`) applied to
valid targets in their star pattern, resolved generically by `weaponStats()`
and `targetsForItem()` — no per-item counting. Shield, Carrot, Gem Aegis
and Potion instead carry a `passive` **self-aura** descriptor
(`star: "self"`, `affects: ["owner"]`): being placed is enough, and
`resolveSupports()` aggregates their numeric fields (e.g. `carrotRegen`,
`gemshieldDamageReduction`, `shieldBlockChance`) into the supports data
the battle engine consumes.

**Potion fix:** Healing Potion heals 8 HP at battle start, and any overheal
converts to block instead of being wasted at full HP.

## Stats foundation (weapon stats, stamina, damage pipeline, fatigue)

Anime display names (e.g. Wado Ichimonji, Gae Bolg, Hiraikotsu, Golden
Banana, Seirei Gem Aegis; full list in `CONTEXT.md` section 8f) are
**display-only** renames of `name` —
def `id`s, tags, icons, shapes and prices are unchanged, so saved ghost
layouts (`{defId, x, y, rot}`) keep working. Mechanical vocabulary (Block,
Poison, Stamina, Crit) is deliberately kept in descriptions/logs so rules
stay searchable.

Every weapon def now carries `damageMin`/`damageMax`, `accuracy` (0–100),
`staminaCost` and `sockets` (real socketing — see Socketing below); the legacy `damage`
field remains as the nominal average. Combat rolls uniformly in
`[damageMin, damageMax]`, then adds adjacency `bonusDmg` (Whetstone/Ruby/
Gem Aegis) — `weaponStats()` returns the resolved range/accuracy/stamina.

Each combatant has a **Stamina** pool (max 5, regenerates 1/s), **buffs**
(Empower, Heat, Luck, Regen, Spikes, Vampirism, Mana), **debuffs** (Blind,
Cold, Poison) and **status** fractions (Damage Reduction, Crit Resist,
Block chance), plus a Fatigue counter. Initial stacks are data-driven from
item passives via `resolveSupports()`: each Sweet Mikan Carrot gives +1
Regen stack (heals 1 HP per stack every 2s), each Seirei Gem Aegis gives
+10% Damage Reduction and +10% Crit Resist, and each Aegis Tower Shield
gives 30% Block chance (its periodic Block grant is unchanged).

**Damage pipeline** (per weapon activation):

1. **Cooldown** — effective cooldown accounts for Heat/Cold:
   `effCD = base / clamp(1 + (heat − cold) × 0.02, 0.1, 10)`.
2. **Stamina gate** — if stamina < weapon cost the attack **fizzles** (no
   attack event, timer resets, logged). Otherwise the cost is paid.
3. **Accuracy** — `hitChance = clamp(accuracy + luck×5 − blind×5, 0, 100)`.
   A miss still shows the attack visual (as MISS) but deals no damage and
   applies no Poison.
4. **Damage roll** — uniform roll + Empower; Crit (×2) is resisted by the
   defender's Crit Resist roll (` crit resisted` in the log).
5. **Shield Block chance** — a successful roll negates the hit entirely.
6. **Block (Guard)** absorbs a flat amount, then **Damage Reduction %**
   applies last to the remainder (`ceil`, min 0).
7. **Vampirism/Spikes** — on-hit Lifesteal-style healing capped by damage
   dealt; melee hits into Spikes take capped damage back, bypassing Block.

**Poison** ticks every 2s for its stack count, **stacks never decay**, and
it bypasses Block and Damage Reduction (direct HP).

**Nightfall fatigue:** at 17s the stage darkens and, every 1s, each side's
Fatigue counter grows (`counter + floor(counter/10) + 1`, switching to `/5`
after 60s) and deals that much direct damage (bypasses Block/DR). Battles
now end by death; a 90s cap with the HP% tiebreak remains as a safety net.

## Trigger engine, wizard & food builds, socketing, recipes

**Triggers.** Item defs can carry trigger descriptors
(`{ trigger, chance?, internalCooldown?, interval?, …effects }`). The battle
engine dispatches them per item instance, each with its own internal cooldown
(ICD), and every proc is logged with provenance:
` <item> procs (<trigger>): <effect>`. Firing points, in pipeline order:
`onAttack` after stamina is paid (before the accuracy roll) · `onHit` after
accuracy success and the shield Block-chance roll (misses/blocked hits never
proc it) · `onCrit` after the crit is confirmed · `onHeal` when a heal lands ·
`onEat` when a Food item's effect fires · `onPoisonTick` when poison ticks on
that combatant · `onBattleStart` once at battle start · `onTick` every
`interval` seconds (shield/gem Block grants, crystal/spellbook Mana). The old
Shield/Gem Aegis Block timers, Potion start-heal (overheal → Block) and Carrot
Regen now run through this same engine; Banana poison fires `onEat` when it
applies, and the Regen tick fires `onEat`/`onHeal`.

**Mana (wizard build).**  Star Wand gains 1 Mana on hit (0.5s ICD) ·  Mana
Crystal +1 Mana every 3s ·  Seirei Spellbook +1 Mana per adjacent Arcane
item every 4s ·  Apprentice Staff, on attack: if you have ≥3 Mana, spend 3
for +2 damage per Mana spent added to that attack (1s ICD). All arcane items
carry the `arcane` tag. Weakness: slow ramp — burst the wizard before the
first cast.

**Fullness (food build).** Whenever a Food item's battle effect fires (Banana
or Fruit Platter poison applying, a food Regen tick), the owner gains
**+1 Fullness** (cap 20) **and +1 Block**, logged as . Payoffs:  Moonlit
Frying Pan deals +1 damage per *distinct* adjacent Food item (resolved at
battle start from its `plus→food` pattern), and Fullness itself is your
rolling Block pool. Weakness: needs food items placed and battles to run
long enough to eat.

**Socketing.** Placed items may carry `sockets: [gemDefId, …]` (up to the
host def's socket count; validated when ghosts/loadouts load — old layouts
without sockets are still valid). Hold a gem and drop/click it onto a
friendly weapon with a free socket; click a socketed chip's  to unsocket it
back to the stash. Socketed effects apply to that host only:

| Gem | Socketed in a weapon | Loose in backpack |
|---|---|---|
|  Akuma Ruby | host +1 dmg, +20% Crit | adjacent weapons +1 dmg, +20% Crit |
|  Raiden Topaz | host cooldown ×0.85, +5% Accuracy (per topaz) | adjacent weapons +5% Accuracy |
|  Frost Sapphire | host applies 1 Cold on hit | adjacent weapons +10% Crit |

**Recipes** (`RECIPES` in `src/game/items.ts`; open the Recipe Book panel, or
answer the combine prompt that appears when every piece is on your board —
"Later" dismisses it and the Recipe Book stays available, badged with the
mergeable count): sharpened/fused weapons (Sword+Whetstone → Muramasa,
Sword+Sword → Excalibur, Sword+Ruby → Caladbolg II, Dagger+Ruby → Tobiume,
Spear+Spear → Fangtian Huaji, Bow+Bow → Sacred Longbow, Club+Club → Iron
Hammer), elemental gem infusions (Axe+Ruby → Sandai Kitetsu, Pan+Ruby →
Searing Pan, Club+Ruby → Pyrebrand Torch, Spear+Sapphire → Sode no
Shirayuki, Bow+Sapphire → Weisslogia, War Scythe+Ruby → Reaper's Death
Scythe), magic (Wand+Crystal → Ryujin Jakka, Staff+Topaz → Vajra,
Crystal+Crystal → Prismatic Orb, Crystal+Ruby → Corrupted Crystal),
defense/potions (Shield+Ruby → Seirei Gem Aegis, Shield+Shield →
Dragonscale Armor, Potion+Crystal → Prismal Elixir), and food
(Banana+Carrot → Fruit Platter, Carrot+Carrot → Moonberry Cupcake,
Pan+Amethyst Egg → Eggscalibur). Merge consumes one instance of each
component from stash+backpack (socketed gems on a consumed placed item
return to the stash) and puts the result in your stash. Recipe-book results
marked recipeOnly are not sold in the shop, so components stay the draw;
all components are drawn from their normal rarity tier (see Shop odds below),
keeping every recipe a reachable plan.

**Item expansion (live).** The roster is now **434 defs** in
`src/game/items.js` — the original 26 (ids/order unchanged, so saved ghosts
still validate) plus 408 parity-expansion defs (111 weapons, 297 supports),
matching the researched count of unique grid items in the original game
(459 type-listings across Accessory/Armor/Bag/Food/Gemstone/Gloves/Helmet/
Pet/Playing Card/Potion/Shield/Shoes/Weapon/Book/Spell/Chess Piece; 58 Skills
and the class system are separate systems and excluded). Bags/pets/books/
spells are represented as plain grid items with existing support mechanics
(no container slots yet), new gems are loose-only until socketed effects
land, and intended-legendary defs are recorded at epic rarity (there is no
separate legendary pool yet). Every def, original and expansion alike, has
a PNG icon (see Artwork above and `public/assets/items/README-license.txt`
for the per-pack file-to-def mapping).

**Shop odds (tier-first).** With 425 shop-pool defs (278 common / 101 rare /
46 epic), the shop first picks a **rarity tier** per slot — common 70% /
rare 25% / epic 5% (`SHOP_TIER_WEIGHTS` in `src/game/items.js`; legendary 5%
is reserved for future legendary-rarity defs) — then picks uniformly at
random among that tier's defs, excluding `recipeOnly` results. A specific
def's chance is therefore tierWeight/tierCount (e.g. one common ≈ 0.25% per
slot, one epic ≈ 0.11% per slot): every tier and every def stays obtainable,
and the odds do not shift as the pool grows. Reroll costs 1g for the
first four rerolls of a round, then 2g, and replaces every non-reserved slot
(sold slots refill and unwanted unsold items are replaced); sell
pays half price rounded up (so a sale item can be resold for exactly what
you paid). Gold income is round-only per the table in step 1 above, with
unspent gold carrying over and no interest.

**Gold items.** Placed (not stashed) Piggybank and Lucky Piggy each pay 1g
when you enter the shop; placed Box of Riches generates a random gem to
your stash on shop entry (Piggy of Riches generates 2); a placed Customer
Card makes your first purchase each round free (adaptation — the original
rarity-up/trade effect needs a trade system we do not have yet).

**Artwork.** Every one of the 434 defs now has a real PNG icon (`asset`
field, shown in the shop, stash, backpack, drag ghost, Recipe Book, battle
boards and flying projectiles): 46 icons from the 48 Chibi Weapons & Armor
Icons pack by Antahonist (commercial use allowed, ship-inside-a-game, no
attribution required), 138 icons from CC0 packs (Kenney Food Kit, Board Game
Icons, Game Icons and its expansion; the Pixemith Free Item Icon Pack by
ArslanEren-Dev; Kettoman RPG Essentials sheet slices — Kenney/Pixemith/
Kettoman credit appreciated but not required by their CC0 licences), 185 icons
from licence-verified packs downloaded 2026-12-16 (Wuxia Weapon Icons by Orh
Studio, CC0; Weapon Asset Pack; Gothic Weapons by Voidlune; Ancient Arms
sampler by LumioLab; Free Weapon Icons by MedievalMore; Pixarts sample RPG
icons; Pixel Magic Spell Effects Icons by reodesuxz; 100 Pixel Art Spellbooks
by iguiw; Free Dark Magic Pixel Effects by cs5475, CC0; Cats Pack by Suzana
Assets, CC0 per its store page; Free Pixel Portals & Runes by Mira Forge;
30 Free RPG Icons by In The Void; Medieval Items Props by TheBeesKnees13; and
16 magical-girl icons by Alex Kovacs - CC BY 4.0, attribution: "100
magical-girl pixel art icons by Alex Kovacs (alexkovacsart.itch.io), CC BY
4.0"), 40 further icons from the 2026-12-16 fallback-assets bundle
(Nasha's Cozy Pets Pack by Nasha; DogPack by creedey; Pixel Animals Pack
by pulsarcp, CC0; Free Pets Pack by Frakassets - CC BY 4.0, attribution:
"Free Pets Pack sprites by Frakassets (frakassets.itch.io), CC BY 4.0";
Slime Essentials by Sprite Kitchen; Creature & Pet Starter by
JustaDev101; Pixel Farm Animals Sprites by reodesuxz; Pond Life Sprites
Pack by bobkingg, CC0), all cropped/recoloured by
`tools/replace-fallback-art.py` / `tools/crop-fallback-pack.py`, and the
remaining 25 generated fallback icons produced in-repo by
`tools/generate-fallback-icons.py` (rarity tile + geometric motif + monogram,
no third-party licence). Exact licences, source URLs and the full
file-to-def mapping are recorded in `public/assets/items/README-license.txt`.
No item def uses an emoji icon any more; the 1–3 letter `icon` monogram
(`.icon-mono` badge) remains only as a fallback label if image rendering
ever fails.

**Weapon names.** Display names only (def ids unchanged): the 12 core weapons
carry iconic names (Wado Ichimonji, Rule Breaker, Gae Bolg, Mjolnir, Agni
Gandiva, Dragonslayer, Excalibur, Fuin no Tsue, Ruyi Jingu Bang, Muramasa,
Sandai Kitetsu, Ryujin Jakka), and 111 more weapons were renamed to named
weapons from anime/manga matched by form (for example Hiraikotsu the
boomerang, the Flying Raijin Kunai, Lambent Light the rapier, Fangtian Huaji
the halberd, Fairy Tail's named dragons for the dragon-pet weapons, the
Moon Stick and Cutie Moon Rod staffs, Tessaiga and Tenseiga for the tusk
weapons, and Pokemon species names such as Ho-Oh and Suicune for pet weapons);
the remaining weapons keep invented or descriptive names where no genuine
named equivalent fits the form (frying pans, food weapons, stones, tools,
torches). Support items also gained anime names where a genuine equivalent
fits by effect (Oran Berry, Max Potion, Book of Darkness, Moon Healing
Escalation, Rho Aias, Blue-Eyes White Dragon, and Pokemon or Naruto pet
companions such as Murkrow, Gamabunta and Rimuru Tempest). The full
old-to-new tables are in `CONTEXT.md` sections 8f and 8m.

## Run locally

```powershell
cd E:\backpack-wars
npm.cmd install   # (use npm.cmd on this machine — PowerShell blocks npm.ps1)
npm.cmd run dev
# then visit http://localhost:5173
```

Production build: `npm.cmd run build` → static files in `dist/`.

## Enable online multiplayer (Supabase, free)

1. Create a free project at [supabase.com](https://supabase.com) (500 MB DB,
   50k monthly users free; the project pauses after ~1 week of inactivity and
   resumes on visit).
2. In the dashboard go to **SQL Editor**, paste and run [`supabase/schema.sql`](supabase/schema.sql)
   — it creates `builds` (ghost backpacks + rating) and `matches` (results)
   with Row-Level Security demo policies.
3. Copy `.env.example` to `.env.local` and fill in your Project URL + anon key
   (**Settings → API**). Never expose the `service_role` key in browser code.
4. Restart `npm.cmd run dev`. Header should show ** Online (Supabase)**.

Without keys the game still runs: your ghosts are saved in localStorage and the
arena is seeded with sample builds.

## Files

```
index.html          Vite entry page
src/
  main.jsx          React root
  App.jsx           UI: shop, backpack, opponents, battle panel
  index.css         Tailwind + backpack/battle custom styles
  game/
    items.js        Item defs (434), grid placement, adjacency synergies, tier-first shop draw, monsters
    battle.js       Symmetrical auto-battle engine (player vs monster/ghost)
    ghosts.js       Ghost data layer: localStorage + optional Supabase REST
supabase/schema.sql Database schema for online ghosts
legacy-vanilla/     The original pure-JS version (kept for reference)
```

## Ideas for v2

- Live 1v1 rooms (Supabase Realtime or Cloudflare Durable Objects) on top of ghosts
- Authoritative server-side battle simulation for ranked anti-cheat
- Accounts/login tie-in (`owner_id` → `auth.uid()`), leaderboards from `rating`
- Item upgrades, backpack shapes, character classes, sound effects

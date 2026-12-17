# Isekai Inventory — Pocket-Sekai Auto Battles

**Pack your bag. Build wild synergies. Watch your gear fight.**

**Isekai Inventory** is a browser-based spatial inventory auto-battler inspired by *Backpack Battles*. Draft weapons, armor, food, potions, pets, and gemstones from Truck-kun's travelling shop, fit their shapes together on an expandable backpack grid, and send your hero into fast, deterministic auto-battles against monsters and real player builds.

**[Play Live on Vercel](https://isekai-inventory-beta.vercel.app)**

![Isekai Inventory Main Menu](docs/screenshots/menu.png)

---

## Game Modes

| Mode | Description |
|---|---|
| **Start Adventure** | Solo roguelike run climbing through 85+ round-tiered monsters—from Slimes and Goblins to Dragons and recurring Demon Lord bosses. |
| **Ghost Arena (Async PvP)** | Battle saved player backpacks matched to your current round. Runs also record stage ghosts into a rolling per-round pool so the arena stays varied and fair. |
| **Arena Brawl** | 2–4 player last-player-standing lobbies with shared prep timers, live standings, and Elo rankings. |
| **Live 1v1** | Real-time 15-round head-to-head duels with room codes and seeded deterministic combat. |
| **Deck Builder** | Save custom build blueprints and kits that highlight recommended items in Truck-kun's Shop. |

---

## Pack, Craft, and Synergize

Every square in your backpack counts. Expand your grid with specialized bags, rotate polyomino shapes (`1×1`, `1×3`, `2×2`, L-shapes, and more) to fit tight corners, and position items so their **star patterns** buff neighboring gear.

![Prep Screen — Truck-kun's Shop, Backpack Grid, and Traveller's Kit](docs/screenshots/prep.png)

- **430+ Items & 125+ Weapons** across five rarity tiers (**Common**, **Rare**, **Epic**, **Legendary**, **Godly**) with distinct archetypes (fast daggers, heavy greatswords, arcane staves, bows, and battle pets).
- **Adjacency Synergies**: Place sharpening stones, gems, food, and spellbooks next to matching targets to stack damage, crit, poison, mana, block, and speed.
- **Crafting & `2×` Self-Upgrades**: Shop cards flag combinable items (`Recipe`, `2× Merge`, `CRAFT!`, `2× MERGE!`), hover tooltips show exact recipe progress, and identical twin upgrades can be merged directly by dragging one onto its twin.
- **Gem Socketing**: Socket Rubies, Sapphires, Emeralds, Topazes, and Amethysts directly into weapons and armor—or fuse two identical gems up the 5-tier gemstone chain (`Chipped → Flawed → Regular → Flawless → Perfect`).
- **Fluid Inventory Controls**: Auto-swap on drop when overlapping a single item, right-click or `Shift+Click` to quick-stash, and one-click **Unpack All** to reorganize cleanly.

---

## Real-Time Auto Battles

Once your pack is ready, step into the arena and watch your loadout trigger in real time.

![Battle Screen — Live Auto-Battle with Damage Numbers and Cooldowns](docs/screenshots/battle.png)

- **Deep Combat Pipeline**: Weapon cooldowns, stamina management, accuracy vs. blind, critical hits, shield block chance, flat Guard, damage reduction, lifesteal, thorns, non-decaying Poison, Mana casting, Fullness food combos, and **Nightfall Fatigue** to prevent infinite stalls.
- **Readable Combat Feedback**: Live weapon cooldown bars, glowing item activations, Backpack Battles-style in-battle support link overlays, Three.js particle projectile trails, floating damage/crit numbers, hit flashes, and speed controls (`x1` / `x2` / `x4` + pause).
- **Deterministic Engine**: Seeded RNG ensures PvP matches and replays resolve identically across clients.

---

## Controls & Shortcuts

| Action | Control |
|---|---|
| Pick up / place / auto-swap item | Left-click or drag |
| Rotate held item | `R` / Right-click (clockwise), `Shift+R` / `Q` (counter-clockwise) |
| Cancel held item | `Esc` |
| Quick-stash placed item | Right-click or `Shift+Click` on item |
| Merge `2×` twin upgrade | Drag item onto its glowing twin in the backpack |
| Socket / unsocket gem | Drop gem onto a weapon with a free socket / click `✕` on socket chip |
| Save / load practice loadout | `Ctrl+1` / `2` / `3` to save, `1` / `2` / `3` to load |

---

## Run Locally

### Prerequisites
- [Node.js](https://nodejs.org/) 18+

### Setup
```bash
git clone https://github.com/Firenadoed/Isekai-Inventory.git
cd Isekai-Inventory
npm install
npm run dev
```

On Windows PowerShell (if `npm.ps1` execution is restricted), use `npm.cmd`:
```powershell
npm.cmd install
npm.cmd run dev
```

### Production Build & Checks
```bash
npm run typecheck
npm run lint
npm run build
```

### Optional Online Multiplayer (Supabase)
The game runs completely offline out of the box using localStorage ghosts and seeded opponents. To enable cloud accounts, global leaderboards, online Ghost Arena, and Realtime Live 1v1 / Arena Brawl rooms:

1. Create a free project at [supabase.com](https://supabase.com).
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.
3. Copy `.env.example` to `.env.local` and add your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Restart the dev server.

---

## Tech Stack

- **React 19 + TypeScript + Vite**
- **Tailwind CSS v4**
- **Three.js** (projectile particle trails)
- **Supabase** (optional Auth, Postgres, and Realtime multiplayer)

---

## Credits & Asset Licenses

All item icons, monster sprites, UI icons, and sound effects are licence-verified and documented in:
- [`public/assets/items/README-license.txt`](public/assets/items/README-license.txt)
- [`public/assets/enemies/README-license.txt`](public/assets/enemies/README-license.txt)
- [`public/assets/sounds/README-license.txt`](public/assets/sounds/README-license.txt)

*Inspired by Backpack Battles-style auto-battlers. Not affiliated with Playsaurus or PlayWithFurcifer.*

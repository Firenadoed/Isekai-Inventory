# Shop & Crafting

**Status:** implemented · **Updated:** 2026-12-24 · [GDD](../../GDD.md)

The timed between-round economy where players spend round gold, manage reserves and sales, upgrade 5-tier gemstones, and merge items via recipes.

## Rules

- **Round income:** At the start of each prep phase, players receive round gold plus any placed economy triggers (start-of-shop gold, filled-bag gold bonuses, free first buy, or bonus Chipped Gems delivered to Stash).
- **Shop offers:** Each roll stocks 5 slots weighted by round rarity odds. Individual slots can roll a Sale tag (half price).
- **Reserve & Reroll:** Players can lock any shop slot with Reserve to preserve it across rerolls and rounds. Rerolling refreshes unreserved slots and cancels any active Trade Offer.
- **Prep timer:** Solo prep counts down and auto-starts battle at 0; the timer pauses while the player holds an item or has a confirmation dialog open. Live multiplayer modes use a host-configurable prep timer.
- **Crafting & Recipes:** Placing or holding matching ingredients highlights eligible merges. Recipes cover 2× twin merges, multi-item combinations, and 5-tier gemstone upgrades. Hovering a recipe-tagged shop item previews what it crafts.
- **Socket-aware crafting:** Recipes can consume gems currently socketed inside placed weapons or armor without requiring manual unsocketing.
- **Gemstone progression:** Five gem families (`ruby`, `topaz`, `sapphire`, `emerald`, `amethyst`) upgrade across five tiers; Flawless and Perfect tiers are `recipeOnly` and never appear directly in the shop.

## Numbers

| Parameter | Value | Source |
|---|---|---|
| Shop slots | 5 per roll | `src/game/items.ts` (`SHOP_SLOTS`) |
| Sale chance / discount | 10% chance; `Math.ceil(price / 2)` price | `src/game/items.ts` (`SALE_CHANCE`) |
| Gold by round (R1–R18) | `9, 9, 10, 7, 7, 7, 8, 12, 7, 10, 9, 9, 9, 11, 12, 13, 15, 16` (clamped at 16 for R19+) | `src/game/items.ts` (`GOLD_BY_ROUND`) |
| Solo prep timer | 50s (pauses while holding item / confirm open) | `src/App.tsx` (`SOLO_PREP_SECONDS`) |
| Live prep timer | 60s default (host-configurable) | `src/game/liveMatch.ts` (`PREP_SECONDS`) |
| Total recipes | 61 (41 explicit item recipes + 20 gem-tier upgrades) | `src/game/items.ts` (`RECIPES`) |
| Gem tiers & prices | Chipped (2g Common) → Flawed (4g Rare) → Regular (6g Epic) → Flawless (10g Legendary, `recipeOnly`) → Perfect (16g Godly, `recipeOnly`) | `src/game/items.ts` |

## Edge cases

- **Bonus loot gem drops:** Placed `shopEnteredGems` triggers roll an actual Chipped Gem (matching the 5 gem families) into Stash rather than a placeholder item, and Battle Result previews show the rolled gem.
- **Duplicate-ingredient recipes:** Twin merges (e.g. 2× same gem or item) verify two distinct instances exist rather than double-counting a single placed item.

## History

- **2026-12-24:** Documented implemented shop economy, timers, 5-tier gem ladder, and 61-recipe crafting system.

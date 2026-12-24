# Backpack Grid

**Status:** implemented · **Updated:** 2026-12-24 · [GDD](../../GDD.md)

The spatial inventory board where players expand bag capacity, pack shaped items, align star-buff patterns, and socket gemstones between battles.

## Rules

- **Bag-unlocked cells:** Items can only be placed on cells covered by an owned Bag tile. Locked cells cannot hold items.
- **Shapes & rotation:** Items occupy rectangular footprints or custom cell masks (including 4-orientation L-trominos and irregular masks like Crossbow). Held items rotate 90 degrees via `R`, `Q`, or right-click.
- **Swap-on-drop:** Dropping an item onto a single overlapping item swaps the displaced item into the player's hand; dropping onto multiple items or locked cells is rejected.
- **Move Bags mode:** Toggling Move Bags lets players reposition bag tiles while carrying all items currently seated inside them.
- **Unpack All:** Moves all placed non-bag items into the Stash tray in one action for fast reorganization.
- **Star synergies:** Items with star patterns (`plus`, `ring`, `self`) buff matching adjacent items (weapons, food, etc.) with damage, crit, accuracy, poison, or cooldown speed.
- **Gem sockets:** Weapons support 1–3 sockets (granting damage, lifesteal, cold, poison, or speed); armor and shields support 1–2 sockets (granting heal amp, stun resist, starting mana, resist, reflect, or crit resist). Loose gems placed directly on the grid also trigger passive or periodic effects.
- **Stash & Sell:** Owned unplaced items wait in the Stash tray (inactive in battle). Dropping an item on the Sell zone refunds half its shop price.

## Numbers

| Parameter | Value | Source |
|---|---|---|
| Grid dimensions | 9 cols × 7 rows (63 max slots) | `src/game/items.ts` (`COLS`, `ROWS`) |
| Weapon gem sockets | 1–3 per weapon | `src/game/items.ts` |
| Armor / shield gem sockets | 1–2 per item | `src/game/items.ts` |
| Sell refund | `Math.ceil(price / 2)` (50%, rounded up) | `src/game/items.ts` |
| Shapes supported | `1×1`, `1×2`, `2×1`, `1×3`, `2×2`, `2×3`, `3×2`, L-tromino (3 cells), custom masks | `src/game/items.ts` |

## Edge cases

- **Empty open slots vs. occupied cells:** Unlocked empty cells render dashed `+` sockets and an open-slot count so players can distinguish free space from filled L-shapes at a glance.
- **Socketed gems during crafting:** Recipes can pull a required gem directly out of a weapon or armor socket without manual unsocketing (see [Shop & Crafting](../shop-and-crafting/design.md)).
- **Hover tooltip clamping:** Item tooltips dynamically clamp to viewport bounds so cards near the bottom or edges of the grid stay readable.

## History

- **2026-12-24:** Documented implemented grid rules, dimensions, socket limits, and slot-clarity behavior.

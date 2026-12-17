# Isekai Inventory — Colour Scheme: Portal Twilight

> Design target for the **Isekai Inventory** rename/retheme.
> Status (2026-12-15): **applied** — rename to **Isekai Inventory** + Portal
> Twilight palette landed in `src/index.css` (`:root` tokens) and `src/App.jsx`
> (panels, arena SVG, bars, floaters, primary buttons), plus `index.html`
> title. Verified 2026-12-15: `npm.cmd run build` ✓; dev server (5173) serves
> updated `App.jsx`/`index.css` (HTTP 200, new title/tokens present, old hexes
> `#241d33/#2e2442/#4a3a66/#17131f/#e9c877/#dcb96a/#c9a252` absent from `src/`);
> see `CONTEXT.md` §8c + changelog. Item def ids, tags, mechanics and saved
> ghost data (incl. `backpack-wars:*` localStorage keys) unchanged. This file
> remains the source of truth for colours.

The feel: **another-world twilight sky + glowing portal magic + warm
adventurer parchment**. Dark indigo/violet world, cyan/pink rift glow,
star-gold highlights, cream UI for readability. Avoid muddy browns and
generic medieval palettes.

---

## 1. Core palette

| Role | Colour | Hex | Used for |
|---|---|---|---|
| Void background | Deep indigo | `#17102E` | Page background, deepest shadows |
| Main panels | Twilight violet | `#2E2452` | Prep-phase panels, cards |
| Raised cards | Royal violet | `#3D3170` | Shop/stash cards, hover states |
| Borders | Moon lavender | `#8B7BB8` | Panel/item borders, dividers |
| Text / parchment | Star cream | `#FFF1CF` | Primary text, stat plates, light cards |
| Portal glow / Stamina | Rift cyan | `#4DE8D8` | Stamina, portal effects, links/focus |
| Sakura accent / HP | Neon sakura | `#FF7EB6` | Primary buttons, HP accents, highlights |
| Magic / Epic | Aurora violet | `#9B6BFF` | Magic/epic accents, mana |
| Coins / Crit / Legendary | Star gold | `#FFC94D` | Gold, crits, legendary, rewards |
| Danger / Enemy | Rift coral | `#FF6B81` | Enemy HP, defeat/danger states |

## 2. Battle arena palette

| Element | Colour / gradient |
|---|---|
| Sky | `linear-gradient(180deg, #191238, #3B2A6B 45%, #146B73)` |
| Portal "sun" | Rift cyan core `#4DE8D8`, sakura/aurora rim glow (`#FF7EB6` → `#9B6BFF`) |
| Far hills | `#241743` |
| Near hills / ground | `#17102E` with a warm star-cream path highlight |
| Stat plates | Star cream `#FFF1CF` fill, deep plum `#241B35`-family outline, red name ribbon (keep readable) |
| Night (fatigue) overlay | Deepen toward `#0D0820` at ~55% opacity |

## 3. Semantic / combat colours

| Meaning | Colour | Hex |
|---|---|---|
| HP | Rift red-pink | `#FF5277` |
| HP bar fill accent | Neon sakura | `#FF7EB6` |
| Stamina | Rift cyan | `#3EE6D2` |
| Guard (Block) | Sky blue | `#6EC6FF` |
| Poison / debuffs | Toxic violet | `#C77DFF` |
| Fatigue | Dusk violet | `#5B4B8A` |
| Crit | Star gold | `#FFC94D` |
| Heal | Mint green | `#58D68D` |
| Miss / neutral info | Moon lavender grey | `#9A8FB5` |

## 4. Rarity colours

| Rarity | Colour | Hex / gradient |
|---|---|---|
| Common | Moonstone | `#D9D2C3` |
| Rare | Sky | `#57B8FF` |
| Epic | Aurora | `#A06BFF` |
| Legendary | Star gold | `#FFC94D` |
| Godly | Portal gradient | `linear-gradient(90deg, #FF7EB6, #9B6BFF, #4DE8D8)` |

Support items keep their rarity colour as the card/placed-item fill (as
today's `.rarity-*` classes do); weapons likewise.

## 5. CSS variables (drop-in for `src/index.css`)

```css
:root {
  /* Core */
  --void: #17102E;
  --panel: #2E2452;
  --panel-raised: #3D3170;
  --border: #8B7BB8;
  --cream: #FFF1CF;
  --ink: #241B35;

  /* Accents */
  --portal: #4DE8D8;
  --sakura: #FF7EB6;
  --aurora: #9B6BFF;
  --star-gold: #FFC94D;
  --danger: #FF6B81;

  /* Semantic */
  --hp: #FF5277;
  --stamina: #3EE6D2;
  --guard: #6EC6FF;
  --poison: #C77DFF;
  --fatigue: #5B4B8A;
  --crit: #FFC94D;
  --heal: #58D68D;
  --muted: #9A8FB5;

  /* Arena */
  --sky-top: #191238;
  --sky-mid: #3B2A6B;
  --sky-horizon: #146B73;
  --hill-far: #241743;
  --hill-near: #17102E;
}
```

Suggested component mapping when applying:

- Page/prep background: `--void` with a subtle `--sky-*` radial glow at top
- Panels: `--panel` bg, `--border` outline; cards `--panel-raised`
- Primary buttons (Start Battle / Next Round): sakura→coral gradient,
  cream text, plum outline
- Stamina bar: `--stamina`; Guard numeric: `--guard`; HP: `--hp`
- Battle stage: sky gradient above, portal-ring glow where the "sun" is,
  hill silhouettes, night overlay class darkens toward `#0D0820`
- Stat plates: `--cream` fill, `--ink` text/outlines (keep contrast)

## 6. Rules

- **Contrast first:** cream text on violet/void; dark ink text on cream
  plates/cards. Never put sakura pink body text on cream — pink is for
  fills, accents, and large/bold labels only.
- **Glow is rationed:** cyan/pink glow = portal, stamina, crit, godly —
  magical moments only. If everything glows, nothing does.
- **Semantic stability:** HP is always red-pink, Stamina always cyan,
  Guard always sky blue, Poison always violet — never let rarity colours
  override the bar/floater meaning in combat.
- **Gradients:** only three sanctioned gradients — arena sky, portal
  (godly) rarity, and primary-button sakura→coral. Everything else flat.
- **Accessibility:** verify text/background pairs meet WCAG AA for body
  text (cream on `#2E2452`/`#17102E` passes easily); don't rely on colour
  alone for rarities — cards also show rarity text (already the case).

## 7. Applying it (checklist for the implementing agent)

1. Rename the game to **Isekai Inventory** in the same pass (page `<title>`,
   header, README, CONTEXT.md) — display names/tags/ids unchanged.
2. Replace the colour values in `src/index.css` custom classes
   (`.rarity-*`, `.bp-grid`, `.battle-stage`, `.plate`, `.floater.*`,
   `.hp-fill` gradients) with the tokens above; swap Tailwind arbitrary
   hexes in `App.jsx` (panel `#241d33`/`#2e2442` family, amber/red accents)
   for the new variables/palette.
3. Recolour the arena SVG hills/portal and add the night-overlay tint.
4. Verify: `npm.cmd run build`, dev-server spot-check of prep + battle +
   night (fatigue) states, and update this file's status line + `CONTEXT.md`
   changelog (§11) in the same session.

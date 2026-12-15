# Items Still Using Generated Fallback Art

> **Updated 2026-12-16.** Source of truth: the GENERATED section of `public/assets/items/README-license.txt`, enriched with current def data (name/type/rarity) from `src/game/items.js`. This list previously said 65 — that count is stale: a further 40 defs were replaced by the fallback-assets bundle pass recorded at the end of `README-license.txt`, leaving **25**.
> These PNGs were generated in-repo by `tools/generate-fallback-icons.py` (rarity-coloured tile + geometric motif + monogram). They carry no third-party licence. They are the replacement targets for future licence-verified pack hunts (see CONTEXT.md §9) — do not ship-edit them by hand; regenerate via the script or replace with pack art and update the licence mapping.

**Total still on generated fallback: 25** (of 434 defs; the other 409 use licence-verified pack art)

## Summary by motif group

| Motif group | Count |
|---|---|
| gear | 4 |
| bird | 2 |
| cube | 2 |
| paw | 2 |
| star | 2 |
| armor | 1 |
| basket | 1 |
| blob | 1 |
| board | 1 |
| broom | 1 |
| claw | 1 |
| hat | 1 |
| panda | 1 |
| resistor | 1 |
| saw | 1 |
| scale | 1 |
| shield | 1 |
| snake | 1 |

## Full list — NOT changed (still generated fallback)

Status key: **Match found, not wired** = a licence-checked sprite was identified in a downloaded pack but the PNG in `public/assets/items/` has not been replaced yet. **No matching sprite found yet** = no sprite matching the subject was found in any audited/downloaded pack.

| # | Def ID | Display name | Type | Rarity | Generated motif | Asset file | Status |
|---|---|---|---|---|---|---|---|
| 1 | `automanaton` | Doraemon | weapon | rare | gear, stone | `public/assets/items/automanaton.png` | No matching sprite found yet |
| 2 | `broom` | Witch's Broom | weapon | rare | broom, wood | `public/assets/items/broom.png` | No matching sprite found yet |
| 3 | `chainsaw` | Mystletainn | weapon | rare | saw, red | `public/assets/items/chainsaw.png` | No matching sprite found yet |
| 4 | `chess-board` | Chess Board | support | common | board, wood | `public/assets/items/chess-board.png` | No matching sprite found yet |
| 5 | `claws-of-attack` | Goraishi | weapon | common | claw, pale | `public/assets/items/claws-of-attack.png` | Match found, not wired (cs5475 claw frames) |
| 6 | `con-trap-tron` | Con-Trap-Tron | support | common | gear, purple | `public/assets/items/con-trap-tron.png` | No matching sprite found yet |
| 7 | `cubert` | Cubert | support | common | cube, orange | `public/assets/items/cubert.png` | No matching sprite found yet |
| 8 | `employee-uniform` | Employee Uniform | support | common | armor, blue | `public/assets/items/employee-uniform.png` | No matching sprite found yet |
| 9 | `fedora` | Fedora | support | common | hat, brown | `public/assets/items/fedora.png` | No matching sprite found yet |
| 10 | `hypercube` | Hypercube | support | rare | cube, rainbow | `public/assets/items/hypercube.png` | No matching sprite found yet |
| 11 | `mr-struggles` | Mr. Struggles | support | common | star, red | `public/assets/items/mr-struggles.png` | Match found, not wired (Magical Girl star icons) |
| 12 | `mrs-struggles` | Mrs. Struggles | support | rare | star, pink | `public/assets/items/mrs-struggles.png` | Match found, not wired (Magical Girl star icons) |
| 13 | `owl-spirit-companion` | Hoothoot | support | rare | bird, brown | `public/assets/items/owl-spirit-companion.png` | No matching sprite found yet |
| 14 | `pandamonium` | Monokuma | weapon | common | panda, black | `public/assets/items/pandamonium.png` | No matching sprite found yet |
| 15 | `rat-chef` | Rat Chef | support | rare | blob, white | `public/assets/items/rat-chef.png` | Match found, not wired (TrulyMalicious rat.png, CC BY) |
| 16 | `resistor` | Resistor | support | rare | resistor, red | `public/assets/items/resistor.png` | No matching sprite found yet |
| 17 | `scale` | Scale | support | common | scale, gold | `public/assets/items/scale.png` | No matching sprite found yet |
| 18 | `shovel-b01-3000` | Shovel-B01 3000 | support | common | gear, stone | `public/assets/items/shovel-b01-3000.png` | No matching sprite found yet |
| 19 | `sloth` | Slaking | support | common | paw, brown | `public/assets/items/sloth.png` | No matching sprite found yet |
| 20 | `snake` | Ekans | support | rare | snake, poison | `public/assets/items/snake.png` | Match found, not wired (Pixemith CC0 snake) |
| 21 | `spiked-wall` | Spiked Wall | support | epic | shield, stone | `public/assets/items/spiked-wall.png` | Match found, not wired (Pixarts/medieval shields) |
| 22 | `spring-loader` | Spring Loader | support | common | gear, stone | `public/assets/items/spring-loader.png` | Match found, not wired (Nasha spring toy) |
| 23 | `squirrel` | Pachirisu | support | common | paw, orange | `public/assets/items/squirrel.png` | No matching sprite found yet |
| 24 | `vineweave-basket` | Vineweave Basket | support | common | basket, nature | `public/assets/items/vineweave-basket.png` | No matching sprite found yet |
| 25 | `wolpertinger` | Wolpertinger | support | common | bird, brown | `public/assets/items/wolpertinger.png` | No matching sprite found yet |

## Notes

- **7 of the 25 have a match identified but not yet wired** (rows 5, 11, 12, 15, 20, 21, 22 above): the candidate sprites sit in the downloaded bundles at the project root (`fallback-assets-packs.zip`, `monsters-packs.zip`, `anime-assets-packs.zip`, `attack-effects-packs.zip`). Wiring them in still requires per-file licence recording + `README-license.txt` updates — that step has not been done for these 7.
- **The other 18 have no matching sprite** in any audited/downloaded pack (filename scan across ~15 pack zips returned zero hits for panda, squirrel, sloth, broom, chess-board, fedora, uniform, resistor, basket, shovel, gear/robot, cube). Remaining candidates for these are a dedicated pack hunt or custom-drawn art.
- The other 409 of 434 defs use licence-verified pack art (Antahonist, Kenney CC0, Pixemith CC0, TrulyMalicious CC-BY for enemies, SpriteCanvas CC0, and the commercial packs recorded in `README-license.txt`).
- When a def gets real pack art: replace its PNG in `public/assets/items/`, move its row in `README-license.txt` from GENERATED to the pack mapping, regenerate this list, and add a CONTEXT.md changelog entry (§11).

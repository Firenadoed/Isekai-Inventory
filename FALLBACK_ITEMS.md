# Items Still Using Generated Fallback Art

> **25 of 434 defs** still use generated fallback PNGs (in-repo `tools/generate-fallback-icons.py`: rarity-coloured tile + geometric motif + monogram). The other 409 use licence-verified pack art. Every def has an asset file — none fall back to in-game monogram text. Full licence mapping: `public/assets/items/README-license.txt` (GENERATED section).
> Generated 2026-12-16 from live `src/game/items.ts` def data.

## Summary

| # | Item | Def ID | Type | Rarity | Fallback motif | Status |
|---|---|---|---|---|---|---|
| 1 | Doraemon | `automanaton` | weapon | rare | gear, stone | No matching sprite yet |
| 2 | Witch's Broom | `broom` | weapon | rare | broom, wood | No matching sprite yet |
| 3 | Mystletainn | `chainsaw` | weapon | rare | saw, red | No matching sprite yet |
| 4 | Chess Board | `chess-board` | support | common | board, wood | No matching sprite yet |
| 5 | Goraishi | `claws-of-attack` | weapon | common | claw, pale | Match found, not wired |
| 6 | Con-Trap-Tron | `con-trap-tron` | support | common | gear, purple | No matching sprite yet |
| 7 | Cubert | `cubert` | support | common | cube, orange | No matching sprite yet |
| 8 | Employee Uniform | `employee-uniform` | support | common | armor, blue | No matching sprite yet |
| 9 | Fedora | `fedora` | support | common | hat, brown | No matching sprite yet |
| 10 | Hypercube | `hypercube` | support | rare | cube, rainbow | No matching sprite yet |
| 11 | Mr. Struggles | `mr-struggles` | support | common | star, red | Match found, not wired |
| 12 | Mrs. Struggles | `mrs-struggles` | support | rare | star, pink | Match found, not wired |
| 13 | Mori no Fukuro | `owl-spirit-companion` | support | rare | bird, brown | No matching sprite yet |
| 14 | Monokuma | `pandamonium` | weapon | common | panda, black | No matching sprite yet |
| 15 | Rat Chef | `rat-chef` | support | rare | blob, white | Match found, not wired |
| 16 | Resistor | `resistor` | support | rare | resistor, red | No matching sprite yet |
| 17 | Scale | `scale` | support | common | scale, gold | No matching sprite yet |
| 18 | Shovel-B01 3000 | `shovel-b01-3000` | support | common | gear, stone | No matching sprite yet |
| 19 | Kuuya the Sloth | `sloth` | support | common | paw, brown | No matching sprite yet |
| 20 | Hebiko | `snake` | support | rare | snake, poison | Match found, not wired |
| 21 | Spiked Wall | `spiked-wall` | support | epic | shield, stone | Match found, not wired |
| 22 | Spring Loader | `spring-loader` | support | common | gear, stone | Match found, not wired |
| 23 | Risuko | `squirrel` | support | common | paw, orange | No matching sprite yet |
| 24 | Vineweave Basket | `vineweave-basket` | support | common | basket, nature | No matching sprite yet |
| 25 | Wolpertinger | `wolpertinger` | support | common | bird, brown | No matching sprite yet |

## What each item is supposed to be

### 1. Doraemon (`automanaton`)

- **What it is:** A round robot-cat companion (Doraemon-inspired) — a gadget weapon: a cat-shaped automaton for hitting things.
- **In-game:** weapon, rare, 6g, 1×1 — "3-6 dmg every 1.3s; onHit proc"
- **Current fallback art:** generated tile (motif: gear, stone) at `/assets/items/automanaton.png`
- **Replacement status:** No matching sprite found yet

### 2. Witch's Broom (`broom`)

- **What it is:** A witch's flying broomstick — wooden handle with bristles, ridden (and swung) like a weapon.
- **In-game:** weapon, rare, 6g, 1×1 — "4-7 dmg every 1.4s; onHit proc"
- **Current fallback art:** generated tile (motif: broom, wood) at `/assets/items/broom.png`
- **Replacement status:** No matching sprite found yet

### 3. Mystletainn (`chainsaw`)

- **What it is:** A roaring chainsaw (named Mystletainn, the mistletoe sword of Norse myth, in display text only).
- **In-game:** weapon, rare, 6g, 2×1 — "3-6 dmg every 1.2s; onHit proc"
- **Current fallback art:** generated tile (motif: saw, red) at `/assets/items/chainsaw.png`
- **Replacement status:** No matching sprite found yet

### 4. Chess Board (`chess-board`)

- **What it is:** A wooden chess board — a flat board-game support piece.
- **In-game:** support, common, 3g, 2×2 — "Adjacent weapons +10% Crit"
- **Current fallback art:** generated tile (motif: board, wood) at `/assets/items/chess-board.png`
- **Replacement status:** No matching sprite found yet

### 5. Goraishi (`claws-of-attack`)

- **What it is:** A set of razor claws (Goraishi, named for a lightning technique) worn/held as a striking weapon.
- **In-game:** weapon, common, 4g, 1×1 — "3-6 dmg every 1.3s; onHit proc"
- **Current fallback art:** generated tile (motif: claw, pale) at `/assets/items/claws-of-attack.png`
- **Replacement status:** Match found, not wired (cs5475 claw frames)

### 6. Con-Trap-Tron (`con-trap-tron`)

- **What it is:** A trap contraption robot — a gear-driven trick/trap gadget support.
- **In-game:** support, common, 4g, 1×2 — "Owner Regen +1 stack while placed"
- **Current fallback art:** generated tile (motif: gear, purple) at `/assets/items/con-trap-tron.png`
- **Replacement status:** No matching sprite found yet

### 7. Cubert (`cubert`)

- **What it is:** Cubert — a cute living cube companion (blocky buddy).
- **In-game:** support, common, 3g, 1×1 — "Pet companion: adjacent weapons +1 dmg"
- **Current fallback art:** generated tile (motif: cube, orange) at `/assets/items/cubert.png`
- **Replacement status:** No matching sprite found yet

### 8. Employee Uniform (`employee-uniform`)

- **What it is:** A work uniform worn as armor/clothing defense.
- **In-game:** support, common, 3g, 1×1 — "Gain 3 Block every 2.5s, Damage Reduction"
- **Current fallback art:** generated tile (motif: armor, blue) at `/assets/items/employee-uniform.png`
- **Replacement status:** No matching sprite found yet

### 9. Fedora (`fedora`)

- **What it is:** A brown fedora hat worn as a support accessory.
- **In-game:** support, common, 4g, 1×1 — "Gain 3 Block every 2.5s, Block chance"
- **Current fallback art:** generated tile (motif: hat, brown) at `/assets/items/fedora.png`
- **Replacement status:** No matching sprite found yet

### 10. Hypercube (`hypercube`)

- **What it is:** A rainbow hypercube artifact — a shimmering multi-dimensional cube support.
- **In-game:** support, rare, 6g, 2×2 — "Adjacent weapons +10% Crit"
- **Current fallback art:** generated tile (motif: cube, rainbow) at `/assets/items/hypercube.png`
- **Replacement status:** No matching sprite found yet

### 11. Mr. Struggles (`mr-struggles`)

- **What it is:** Mr. Struggles — a star-shaped doll companion (from Backpack Battles, where the doll's hands grant auras).
- **In-game:** support, common, 3g, 1×1 — "Adjacent weapons +1 dmg"
- **Current fallback art:** generated tile (motif: star, red) at `/assets/items/mr-struggles.png`
- **Replacement status:** Match found, not wired (Magical Girl star icons)

### 12. Mrs. Struggles (`mrs-struggles`)

- **What it is:** Mrs. Struggles — the pink star-doll counterpart companion.
- **In-game:** support, rare, 6g, 1×2 — "Adjacent weapons +10% Crit"
- **Current fallback art:** generated tile (motif: star, pink) at `/assets/items/mrs-struggles.png`
- **Replacement status:** Match found, not wired (Magical Girl star icons)

### 13. Mori no Fukuro (`owl-spirit-companion`)

- **What it is:** an owl spirit companion pet.
- **In-game:** support, rare, 6g, 2×1 — "Pet companion: heal 2 HP every 4s while placed"
- **Current fallback art:** generated tile (motif: bird, brown) at `/assets/items/owl-spirit-companion.png`
- **Replacement status:** No matching sprite found yet

### 14. Monokuma (`pandamonium`)

- **What it is:** Monokuma — a black-and-white bear weapon/puppet (Danganronpa-inspired).
- **In-game:** weapon, common, 4g, 1×1 — "9-12 dmg every 1.8s; onCrit proc"
- **Current fallback art:** generated tile (motif: panda, black) at `/assets/items/pandamonium.png`
- **Replacement status:** No matching sprite found yet

### 15. Rat Chef (`rat-chef`)

- **What it is:** A rat chef companion — a white rat cook (Ratatouille-inspired).
- **In-game:** support, rare, 6g, 1×3 — "Pet companion: heal 2 HP every 4s while placed"
- **Current fallback art:** generated tile (motif: blob, white) at `/assets/items/rat-chef.png`
- **Replacement status:** Match found, not wired (TrulyMalicious rat.png, CC BY)

### 16. Resistor (`resistor`)

- **What it is:** An electronic resistor component — a small red-banded cylinder gadget support.
- **In-game:** support, rare, 6g, 1×1 — "Gain 1 Mana every 4s while placed"
- **Current fallback art:** generated tile (motif: resistor, red) at `/assets/items/resistor.png`
- **Replacement status:** No matching sprite found yet

### 17. Scale (`scale`)

- **What it is:** A golden weighing scale (balance) support.
- **In-game:** support, common, 3g, 1×1 — "Adjacent weapons +10% Crit"
- **Current fallback art:** generated tile (motif: scale, gold) at `/assets/items/scale.png`
- **Replacement status:** No matching sprite found yet

### 18. Shovel-B01 3000 (`shovel-b01-3000`)

- **What it is:** Shovel-B01 3000 — a robot shovel gadget support.
- **In-game:** support, common, 4g, 1×2 — "Pet companion: Regen +1 stack while placed"
- **Current fallback art:** generated tile (motif: gear, stone) at `/assets/items/shovel-b01-3000.png`
- **Replacement status:** No matching sprite found yet

### 19. Kuuya the Sloth (`sloth`)

- **What it is:** a sleepy sloth companion pet.
- **In-game:** support, common, 3g, 2×1 — "Pet companion: adjacent weapons +1 dmg"
- **Current fallback art:** generated tile (motif: paw, brown) at `/assets/items/sloth.png`
- **Replacement status:** No matching sprite found yet

### 20. Hebiko (`snake`)

- **What it is:** a snake companion pet.
- **In-game:** support, rare, 6g, 2×2 — "Pet companion: heal 2 HP every 4s while placed"
- **Current fallback art:** generated tile (motif: snake, poison) at `/assets/items/snake.png`
- **Replacement status:** Match found, not wired (Pixemith CC0 snake)

### 21. Spiked Wall (`spiked-wall`)

- **What it is:** A spiked wall — a defensive barricade studded with spikes.
- **In-game:** support, epic, 9g, 2×2 — "Gain 8 Block every 3s"
- **Current fallback art:** generated tile (motif: shield, stone) at `/assets/items/spiked-wall.png`
- **Replacement status:** Match found, not wired (Pixarts/medieval shields)

### 22. Spring Loader (`spring-loader`)

- **What it is:** A spring-loaded toy/gadget (spring toy loader).
- **In-game:** support, common, 3g, 2×1 — "Owner Regen +1 stack while placed"
- **Current fallback art:** generated tile (motif: gear, stone) at `/assets/items/spring-loader.png`
- **Replacement status:** Match found, not wired (Nasha spring toy)

### 23. Risuko (`squirrel`)

- **What it is:** a squirrel companion pet.
- **In-game:** support, common, 3g, 1×1 — "Pet companion: adjacent weapons +1 dmg"
- **Current fallback art:** generated tile (motif: paw, orange) at `/assets/items/squirrel.png`
- **Replacement status:** No matching sprite found yet

### 24. Vineweave Basket (`vineweave-basket`)

- **What it is:** A woven vine basket — a nature container support.
- **In-game:** support, common, 4g, 1×2 — "Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled"
- **Current fallback art:** generated tile (motif: basket, nature) at `/assets/items/vineweave-basket.png`
- **Replacement status:** No matching sprite found yet

### 25. Wolpertinger (`wolpertinger`)

- **What it is:** A wolpertinger — a mythical creature with a rabbit's body, antlers and small wings.
- **In-game:** support, common, 4g, 2×1 — "Pet companion: Regen +1 stack while placed"
- **Current fallback art:** generated tile (motif: bird, brown) at `/assets/items/wolpertinger.png`
- **Replacement status:** No matching sprite found yet

# Items Still Using Generated Fallback Art

> **25 of 434 defs** still use generated fallback PNGs (in-repo `tools/generate-fallback-icons.py`: rarity-coloured tile + geometric motif + monogram). The other 409 use licence-verified pack art. Every def has an asset file — none fall back to in-game monogram text. Full licence mapping: `public/assets/items/README-license.txt` (GENERATED section).
> Generated 2026-12-16 from live `src/game/items.ts` def data.

## Replacement asset spec (applies to every item below)

- **Format:** PNG, RGBA, with real transparency (alpha channel). No baked-in backgrounds — no white, black, or checkerboard fills (see the `knight.png` baked-checkerboard problem); transparent pixels must actually be transparent.
- **Size:** longest side **128px** (418 of the current 434 item assets are exactly this; 16 large-art pieces are 256px). Keep the subject's aspect ratio; alpha-trim empty borders, then pad ~3% transparent margin so the subject is centered with a small breathing margin on all sides.
- **Art style:** chunky pixel-art game item sprite matching the existing packs (Kenney / Pixemith / Chibi Weapons style): readable silhouette even at 32px, bold darker outline, saturated flat colors with 1-2 shadow tones, crisp pixels (source at 32x32 scaled x4 nearest-neighbour, or drawn directly at 128x128 pixel-art). Single subject only, three-quarter or side view as natural for the object.
- **Never:** text/letters/watermarks, drop shadows/ground shadows, frames or rarity tiles behind the subject, cropped-off parts.
- **File:** save over `public/assets/items/<defId>.png` (exact def id), then move its row in `public/assets/items/README-license.txt` from GENERATED to the source pack's mapping with licence terms recorded.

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
- **Art target:** Chibi round blue robotic cat (white face oval and belly, red nose, bell on a collar), front-facing, gadget paws.
- **In-game:** weapon, rare, 6g, 1×1 — "3-6 dmg every 1.3s; onHit proc"
- **Current fallback art:** generated tile (motif: gear, stone) at `/assets/items/automanaton.png`
- **Replacement status:** No matching sprite found yet

### 2. Witch's Broom (`broom`)

- **What it is:** A witch's flying broomstick — wooden handle with bristles, ridden (and swung) like a weapon.
- **Art target:** Wooden witch's broomstick angled diagonally, straw bristles bound with twine at the tail end.
- **In-game:** weapon, rare, 6g, 1×1 — "4-7 dmg every 1.4s; onHit proc"
- **Current fallback art:** generated tile (motif: broom, wood) at `/assets/items/broom.png`
- **Replacement status:** No matching sprite found yet

### 3. Mystletainn (`chainsaw`)

- **What it is:** A roaring chainsaw (named Mystletainn, the mistletoe sword of Norse myth, in display text only).
- **Art target:** Orange-and-black chainsaw in side view, grey guide bar with teeth, pull handle on top.
- **In-game:** weapon, rare, 6g, 2×1 — "3-6 dmg every 1.2s; onHit proc"
- **Current fallback art:** generated tile (motif: saw, red) at `/assets/items/chainsaw.png`
- **Replacement status:** No matching sprite found yet

### 4. Chess Board (`chess-board`)

- **What it is:** A wooden chess board — a flat board-game support piece.
- **Art target:** Wooden chess board seen at a slight angle, brown-and-cream checker squares, a couple of chess pieces on it.
- **In-game:** support, common, 3g, 2×2 — "Adjacent weapons +10% Crit"
- **Current fallback art:** generated tile (motif: board, wood) at `/assets/items/chess-board.png`
- **Replacement status:** No matching sprite found yet

### 5. Goraishi (`claws-of-attack`)

- **What it is:** A set of razor claws (Goraishi, named for a lightning technique) worn/held as a striking weapon.
- **Art target:** A single steel claw weapon — three razor blades fanning from a knuckle guard, or a clawed glove.
- **In-game:** weapon, common, 4g, 1×1 — "3-6 dmg every 1.3s; onHit proc"
- **Current fallback art:** generated tile (motif: claw, pale) at `/assets/items/claws-of-attack.png`
- **Replacement status:** Match found, not wired (cs5475 claw frames)

### 6. Con-Trap-Tron (`con-trap-tron`)

- **What it is:** A trap contraption robot — a gear-driven trick/trap gadget support.
- **Art target:** Boxy purple trap robot with gears, a claw arm and a wind-up key on top, front-facing.
- **In-game:** support, common, 4g, 1×2 — "Owner Regen +1 stack while placed"
- **Current fallback art:** generated tile (motif: gear, purple) at `/assets/items/con-trap-tron.png`
- **Replacement status:** No matching sprite found yet

### 7. Cubert (`cubert`)

- **What it is:** Cubert — a cute living cube companion (blocky buddy).
- **Art target:** Cute orange cube buddy with a simple face on the front cube face, stubby feet.
- **In-game:** support, common, 3g, 1×1 — "Pet companion: adjacent weapons +1 dmg"
- **Current fallback art:** generated tile (motif: cube, orange) at `/assets/items/cubert.png`
- **Replacement status:** No matching sprite found yet

### 8. Employee Uniform (`employee-uniform`)

- **What it is:** A work uniform worn as armor/clothing defense.
- **Art target:** Folded/hanging blue work uniform (shirt with collar and pocket), flat front view.
- **In-game:** support, common, 3g, 1×1 — "Gain 3 Block every 2.5s, Damage Reduction"
- **Current fallback art:** generated tile (motif: armor, blue) at `/assets/items/employee-uniform.png`
- **Replacement status:** No matching sprite found yet

### 9. Fedora (`fedora`)

- **What it is:** A brown fedora hat worn as a support accessory.
- **Art target:** Brown fedora hat, three-quarter view, dark band around the crown.
- **In-game:** support, common, 4g, 1×1 — "Gain 3 Block every 2.5s, Block chance"
- **Current fallback art:** generated tile (motif: hat, brown) at `/assets/items/fedora.png`
- **Replacement status:** No matching sprite found yet

### 10. Hypercube (`hypercube`)

- **What it is:** A rainbow hypercube artifact — a shimmering multi-dimensional cube support.
- **Art target:** Rainbow iridescent cube glowing softly, drawn as an isometric cube with light refractions.
- **In-game:** support, rare, 6g, 2×2 — "Adjacent weapons +10% Crit"
- **Current fallback art:** generated tile (motif: cube, rainbow) at `/assets/items/hypercube.png`
- **Replacement status:** No matching sprite found yet

### 11. Mr. Struggles (`mr-struggles`)

- **What it is:** Mr. Struggles — a star-shaped doll companion (from Backpack Battles, where the doll's hands grant auras).
- **Art target:** Red star-shaped plush doll with small stubby limbs and a simple stitched face.
- **In-game:** support, common, 3g, 1×1 — "Adjacent weapons +1 dmg"
- **Current fallback art:** generated tile (motif: star, red) at `/assets/items/mr-struggles.png`
- **Replacement status:** Match found, not wired (Magical Girl star icons)

### 12. Mrs. Struggles (`mrs-struggles`)

- **What it is:** Mrs. Struggles — the pink star-doll counterpart companion.
- **Art target:** Pink star-shaped plush doll with small stubby limbs and a simple stitched face.
- **In-game:** support, rare, 6g, 1×2 — "Adjacent weapons +10% Crit"
- **Current fallback art:** generated tile (motif: star, pink) at `/assets/items/mrs-struggles.png`
- **Replacement status:** Match found, not wired (Magical Girl star icons)

### 13. Mori no Fukuro (`owl-spirit-companion`)

- **What it is:** an owl spirit companion pet.
- **Art target:** Brown owl with large amber eyes and small horn-like ear tufts, soft ethereal wisps around it.
- **In-game:** support, rare, 6g, 2×1 — "Pet companion: heal 2 HP every 4s while placed"
- **Current fallback art:** generated tile (motif: bird, brown) at `/assets/items/owl-spirit-companion.png`
- **Replacement status:** No matching sprite found yet

### 14. Monokuma (`pandamonium`)

- **What it is:** Monokuma — a black-and-white bear weapon/puppet (Danganronpa-inspired).
- **Art target:** Monokuma-style bear head split black/white down the middle — cute side, menacing side, red eye.
- **In-game:** weapon, common, 4g, 1×1 — "9-12 dmg every 1.8s; onCrit proc"
- **Current fallback art:** generated tile (motif: panda, black) at `/assets/items/pandamonium.png`
- **Replacement status:** No matching sprite found yet

### 15. Rat Chef (`rat-chef`)

- **What it is:** A rat chef companion — a white rat cook (Ratatouille-inspired).
- **Art target:** White cartoon rat wearing a chef hat, holding a small spoon, standing upright.
- **In-game:** support, rare, 6g, 1×3 — "Pet companion: heal 2 HP every 4s while placed"
- **Current fallback art:** generated tile (motif: blob, white) at `/assets/items/rat-chef.png`
- **Replacement status:** Match found, not wired (TrulyMalicious rat.png, CC BY)

### 16. Resistor (`resistor`)

- **What it is:** An electronic resistor component — a small red-banded cylinder gadget support.
- **Art target:** Cylinder electronic resistor lying horizontally, red colour bands, short wire leads at both ends.
- **In-game:** support, rare, 6g, 1×1 — "Gain 1 Mana every 4s while placed"
- **Current fallback art:** generated tile (motif: resistor, red) at `/assets/items/resistor.png`
- **Replacement status:** No matching sprite found yet

### 17. Scale (`scale`)

- **What it is:** A golden weighing scale (balance) support.
- **Art target:** Golden balance scale with two pans hanging from chains, centered pillar.
- **In-game:** support, common, 3g, 1×1 — "Adjacent weapons +10% Crit"
- **Current fallback art:** generated tile (motif: scale, gold) at `/assets/items/scale.png`
- **Replacement status:** No matching sprite found yet

### 18. Shovel-B01 3000 (`shovel-b01-3000`)

- **What it is:** Shovel-B01 3000 — a robot shovel gadget support.
- **Art target:** Chunky orange robot shovel gadget — shovel blade with a mechanical/grey handle assembly.
- **In-game:** support, common, 4g, 1×2 — "Pet companion: Regen +1 stack while placed"
- **Current fallback art:** generated tile (motif: gear, stone) at `/assets/items/shovel-b01-3000.png`
- **Replacement status:** No matching sprite found yet

### 19. Kuuya the Sloth (`sloth`)

- **What it is:** a sleepy sloth companion pet.
- **Art target:** Sleepy brown sloth clinging with long arms, calm half-closed eyes, small smile.
- **In-game:** support, common, 3g, 2×1 — "Pet companion: adjacent weapons +1 dmg"
- **Current fallback art:** generated tile (motif: paw, brown) at `/assets/items/sloth.png`
- **Replacement status:** No matching sprite found yet

### 20. Hebiko (`snake`)

- **What it is:** a snake companion pet.
- **Art target:** Coiled snake rearing up with head raised and forked tongue, green/purple scales.
- **In-game:** support, rare, 6g, 2×2 — "Pet companion: heal 2 HP every 4s while placed"
- **Current fallback art:** generated tile (motif: snake, poison) at `/assets/items/snake.png`
- **Replacement status:** Match found, not wired (Pixemith CC0 snake)

### 21. Spiked Wall (`spiked-wall`)

- **What it is:** A spiked wall — a defensive barricade studded with spikes.
- **Art target:** Stone barricade wall studded with grey metal spikes along the top and front face.
- **In-game:** support, epic, 9g, 2×2 — "Gain 8 Block every 3s"
- **Current fallback art:** generated tile (motif: shield, stone) at `/assets/items/spiked-wall.png`
- **Replacement status:** Match found, not wired (Pixarts/medieval shields)

### 22. Spring Loader (`spring-loader`)

- **What it is:** A spring-loaded toy/gadget (spring toy loader).
- **Art target:** Coiled metal spring toy/loader — a compressed spring with a cap/platform on top.
- **In-game:** support, common, 3g, 2×1 — "Owner Regen +1 stack while placed"
- **Current fallback art:** generated tile (motif: gear, stone) at `/assets/items/spring-loader.png`
- **Replacement status:** Match found, not wired (Nasha spring toy)

### 23. Risuko (`squirrel`)

- **What it is:** a squirrel companion pet.
- **Art target:** Chibi orange squirrel sitting upright, big bushy tail curving behind it, holding a nut.
- **In-game:** support, common, 3g, 1×1 — "Pet companion: adjacent weapons +1 dmg"
- **Current fallback art:** generated tile (motif: paw, orange) at `/assets/items/squirrel.png`
- **Replacement status:** No matching sprite found yet

### 24. Vineweave Basket (`vineweave-basket`)

- **What it is:** A woven vine basket — a nature container support.
- **Art target:** Woven vine basket with a handle, green leaves peeking out, warm woody tones.
- **In-game:** support, common, 4g, 1×2 — "Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled"
- **Current fallback art:** generated tile (motif: basket, nature) at `/assets/items/vineweave-basket.png`
- **Replacement status:** No matching sprite found yet

### 25. Wolpertinger (`wolpertinger`)

- **What it is:** A wolpertinger — a mythical creature with a rabbit's body, antlers and small wings.
- **Art target:** Wolpertinger: small rabbit body with antlers and tiny feathered wings, sitting upright.
- **In-game:** support, common, 4g, 2×1 — "Pet companion: Regen +1 stack while placed"
- **Current fallback art:** generated tile (motif: bird, brown) at `/assets/items/wolpertinger.png`
- **Replacement status:** No matching sprite found yet

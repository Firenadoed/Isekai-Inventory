# Fallback Items — All Replaced (2026-12-16)

> **0 generated-tile fallbacks remain.** The last 25 items were replaced on
> 2026-12-16 with AI-generated pixel-art adaptations from `replacement_item_assets.zip`
> (project root, gitignored, not committed). These are **not** licence-verified pack
> art: several are adaptations of third-party character/weapon references and their
> rights are **not cleared** — see the final section of `public/assets/items/README-license.txt`.
> Obtain permissions or replace those designs before commercial distribution.
> Every def still has a 128px-longest-side RGBA asset file (see spec below).

## Replacement asset spec (applies to every item below)

- **Format:** PNG, RGBA, with real transparency (alpha channel). No baked-in backgrounds — no white, black, or checkerboard fills (see the `knight.png` baked-checkerboard problem); transparent pixels must actually be transparent.
- **Size:** longest side **128px** (418 of the current 434 item assets are exactly this; 16 large-art pieces are 256px). Keep the subject's aspect ratio; alpha-trim empty borders, then pad ~3% transparent margin so the subject is centered with a small breathing margin on all sides.
- **Art style:** chunky pixel-art game item sprite matching the existing packs (Kenney / Pixemith / Chibi Weapons style): readable silhouette even at 32px, bold darker outline, saturated flat colors with 1-2 shadow tones, crisp pixels (source at 32x32 scaled x4 nearest-neighbour, or drawn directly at 128x128 pixel-art). Single subject only, three-quarter or side view as natural for the object.
- **Never:** text/letters/watermarks, drop shadows/ground shadows, frames or rarity tiles behind the subject, cropped-off parts.
- **File:** save over `public/assets/items/<defId>.png` (exact def id), then move its row in `public/assets/items/README-license.txt` from GENERATED to the source pack's mapping with licence terms recorded.

## Summary

| # | Item | Def ID | Type | Rarity | Fallback motif | Status |
|---|---|---|---|---|---|---|
| 1 | Doraemon | `automanaton` | weapon | rare | gear, stone | AI-generated replacement |
| 2 | Witch's Broom | `broom` | weapon | rare | broom, wood | AI-generated replacement |
| 3 | Mystletainn | `chainsaw` | weapon | rare | saw, red | AI-generated replacement |
| 4 | Chess Board | `chess-board` | support | common | board, wood | AI-generated replacement |
| 5 | Goraishi | `claws-of-attack` | weapon | common | claw, pale | AI-generated replacement |
| 6 | Con-Trap-Tron | `con-trap-tron` | support | common | gear, purple | AI-generated replacement |
| 7 | Cubert | `cubert` | support | common | cube, orange | AI-generated replacement |
| 8 | Employee Uniform | `employee-uniform` | support | common | armor, blue | AI-generated replacement |
| 9 | Fedora | `fedora` | support | common | hat, brown | AI-generated replacement |
| 10 | Hypercube | `hypercube` | support | rare | cube, rainbow | AI-generated replacement |
| 11 | Mr. Struggles | `mr-struggles` | support | common | star, red | AI-generated replacement |
| 12 | Mrs. Struggles | `mrs-struggles` | support | rare | star, pink | AI-generated replacement |
| 13 | Mori no Fukuro | `owl-spirit-companion` | support | rare | bird, brown | AI-generated replacement |
| 14 | Monokuma | `pandamonium` | weapon | common | panda, black | AI-generated replacement |
| 15 | Rat Chef | `rat-chef` | support | rare | blob, white | AI-generated replacement |
| 16 | Resistor | `resistor` | support | rare | resistor, red | AI-generated replacement |
| 17 | Scale | `scale` | support | common | scale, gold | AI-generated replacement |
| 18 | Shovel-B01 3000 | `shovel-b01-3000` | support | common | gear, stone | AI-generated replacement |
| 19 | Kuuya the Sloth | `sloth` | support | common | paw, brown | AI-generated replacement |
| 20 | Hebiko | `snake` | support | rare | snake, poison | AI-generated replacement |
| 21 | Spiked Wall | `spiked-wall` | support | epic | shield, stone | AI-generated replacement |
| 22 | Spring Loader | `spring-loader` | support | common | gear, stone | AI-generated replacement |
| 23 | Risuko | `squirrel` | support | common | paw, orange | AI-generated replacement |
| 24 | Vineweave Basket | `vineweave-basket` | support | common | basket, nature | AI-generated replacement |
| 25 | Wolpertinger | `wolpertinger` | support | common | bird, brown | AI-generated replacement |

## What each item is supposed to be

### 1. Doraemon (`automanaton`)

- **What it is:** A round robot-cat companion (Doraemon-inspired) — a gadget weapon: a cat-shaped automaton for hitting things.
- **Art target:** Chibi round blue robotic cat (white face oval and belly, red nose, bell on a collar), front-facing, gadget paws.
- **In-game:** weapon, rare, 6g, 1×1 — "3-6 dmg every 1.3s; onHit proc"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: gear, stone) at `/assets/items/automanaton.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art — reference-inspired design, rights NOT cleared (see README-license.txt).

### 2. Witch's Broom (`broom`)

- **What it is:** A witch's flying broomstick — wooden handle with bristles, ridden (and swung) like a weapon.
- **Art target:** Wooden witch's broomstick angled diagonally, straw bristles bound with twine at the tail end.
- **In-game:** weapon, rare, 6g, 1×1 — "4-7 dmg every 1.4s; onHit proc"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: broom, wood) at `/assets/items/broom.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 3. Mystletainn (`chainsaw`)

- **What it is:** A roaring chainsaw (named Mystletainn, the mistletoe sword of Norse myth, in display text only).
- **Art target:** Orange-and-black chainsaw in side view, grey guide bar with teeth, pull handle on top.
- **In-game:** weapon, rare, 6g, 2×1 — "3-6 dmg every 1.2s; onHit proc"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: saw, red) at `/assets/items/chainsaw.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art — reference-inspired design, rights NOT cleared (see README-license.txt).

### 4. Chess Board (`chess-board`)

- **What it is:** A wooden chess board — a flat board-game support piece.
- **Art target:** Wooden chess board seen at a slight angle, brown-and-cream checker squares, a couple of chess pieces on it.
- **In-game:** support, common, 3g, 2×2 — "Adjacent weapons +10% Crit"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: board, wood) at `/assets/items/chess-board.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 5. Goraishi (`claws-of-attack`)

- **What it is:** A set of razor claws (Goraishi, named for a lightning technique) worn/held as a striking weapon.
- **Art target:** A single steel claw weapon — three razor blades fanning from a knuckle guard, or a clawed glove.
- **In-game:** weapon, common, 4g, 1×1 — "3-6 dmg every 1.3s; onHit proc"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: claw, pale) at `/assets/items/claws-of-attack.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art — reference-inspired design, rights NOT cleared (see README-license.txt).

### 6. Con-Trap-Tron (`con-trap-tron`)

- **What it is:** A trap contraption robot — a gear-driven trick/trap gadget support.
- **Art target:** Boxy purple trap robot with gears, a claw arm and a wind-up key on top, front-facing.
- **In-game:** support, common, 4g, 1×2 — "Owner Regen +1 stack while placed"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: gear, purple) at `/assets/items/con-trap-tron.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 7. Cubert (`cubert`)

- **What it is:** Cubert — a cute living cube companion (blocky buddy).
- **Art target:** Cute orange cube buddy with a simple face on the front cube face, stubby feet.
- **In-game:** support, common, 3g, 1×1 — "Pet companion: adjacent weapons +1 dmg"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: cube, orange) at `/assets/items/cubert.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 8. Employee Uniform (`employee-uniform`)

- **What it is:** A work uniform worn as armor/clothing defense.
- **Art target:** Folded/hanging blue work uniform (shirt with collar and pocket), flat front view.
- **In-game:** support, common, 3g, 1×1 — "Gain 3 Block every 2.5s, Damage Reduction"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: armor, blue) at `/assets/items/employee-uniform.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 9. Fedora (`fedora`)

- **What it is:** A brown fedora hat worn as a support accessory.
- **Art target:** Brown fedora hat, three-quarter view, dark band around the crown.
- **In-game:** support, common, 4g, 1×1 — "Gain 3 Block every 2.5s, Block chance"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: hat, brown) at `/assets/items/fedora.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 10. Hypercube (`hypercube`)

- **What it is:** A rainbow hypercube artifact — a shimmering multi-dimensional cube support.
- **Art target:** Rainbow iridescent cube glowing softly, drawn as an isometric cube with light refractions.
- **In-game:** support, rare, 6g, 2×2 — "Adjacent weapons +10% Crit"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: cube, rainbow) at `/assets/items/hypercube.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 11. Mr. Struggles (`mr-struggles`)

- **What it is:** Mr. Struggles — a star-shaped doll companion (from Backpack Battles, where the doll's hands grant auras).
- **Art target:** Red star-shaped plush doll with small stubby limbs and a simple stitched face.
- **In-game:** support, common, 3g, 1×1 — "Adjacent weapons +1 dmg"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: star, red) at `/assets/items/mr-struggles.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art — reference-inspired design, rights NOT cleared (see README-license.txt).

### 12. Mrs. Struggles (`mrs-struggles`)

- **What it is:** Mrs. Struggles — the pink star-doll counterpart companion.
- **Art target:** Pink star-shaped plush doll with small stubby limbs and a simple stitched face.
- **In-game:** support, rare, 6g, 1×2 — "Adjacent weapons +10% Crit"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: star, pink) at `/assets/items/mrs-struggles.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art — reference-inspired design, rights NOT cleared (see README-license.txt).

### 13. Mori no Fukuro (`owl-spirit-companion`)

- **What it is:** an owl spirit companion pet.
- **Art target:** Brown owl with large amber eyes and small horn-like ear tufts, soft ethereal wisps around it.
- **In-game:** support, rare, 6g, 2×1 — "Pet companion: heal 2 HP every 4s while placed"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: bird, brown) at `/assets/items/owl-spirit-companion.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 14. Monokuma (`pandamonium`)

- **What it is:** Monokuma — a black-and-white bear weapon/puppet (Danganronpa-inspired).
- **Art target:** Monokuma-style bear head split black/white down the middle — cute side, menacing side, red eye.
- **In-game:** weapon, common, 4g, 1×1 — "9-12 dmg every 1.8s; onCrit proc"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: panda, black) at `/assets/items/pandamonium.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art — reference-inspired design, rights NOT cleared (see README-license.txt).

### 15. Rat Chef (`rat-chef`)

- **What it is:** A rat chef companion — a white rat cook (Ratatouille-inspired).
- **Art target:** White cartoon rat wearing a chef hat, holding a small spoon, standing upright.
- **In-game:** support, rare, 6g, 1×3 — "Pet companion: heal 2 HP every 4s while placed"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: blob, white) at `/assets/items/rat-chef.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art — reference-inspired design, rights NOT cleared (see README-license.txt).

### 16. Resistor (`resistor`)

- **What it is:** An electronic resistor component — a small red-banded cylinder gadget support.
- **Art target:** Cylinder electronic resistor lying horizontally, red colour bands, short wire leads at both ends.
- **In-game:** support, rare, 6g, 1×1 — "Gain 1 Mana every 4s while placed"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: resistor, red) at `/assets/items/resistor.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 17. Scale (`scale`)

- **What it is:** A golden weighing scale (balance) support.
- **Art target:** Golden balance scale with two pans hanging from chains, centered pillar.
- **In-game:** support, common, 3g, 1×1 — "Adjacent weapons +10% Crit"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: scale, gold) at `/assets/items/scale.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 18. Shovel-B01 3000 (`shovel-b01-3000`)

- **What it is:** Shovel-B01 3000 — a robot shovel gadget support.
- **Art target:** Chunky orange robot shovel gadget — shovel blade with a mechanical/grey handle assembly.
- **In-game:** support, common, 4g, 1×2 — "Pet companion: Regen +1 stack while placed"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: gear, stone) at `/assets/items/shovel-b01-3000.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 19. Kuuya the Sloth (`sloth`)

- **What it is:** a sleepy sloth companion pet.
- **Art target:** Sleepy brown sloth clinging with long arms, calm half-closed eyes, small smile.
- **In-game:** support, common, 3g, 2×1 — "Pet companion: adjacent weapons +1 dmg"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: paw, brown) at `/assets/items/sloth.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 20. Hebiko (`snake`)

- **What it is:** a snake companion pet.
- **Art target:** Coiled snake rearing up with head raised and forked tongue, green/purple scales.
- **In-game:** support, rare, 6g, 2×2 — "Pet companion: heal 2 HP every 4s while placed"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: snake, poison) at `/assets/items/snake.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 21. Spiked Wall (`spiked-wall`)

- **What it is:** A spiked wall — a defensive barricade studded with spikes.
- **Art target:** Stone barricade wall studded with grey metal spikes along the top and front face.
- **In-game:** support, epic, 9g, 2×2 — "Gain 8 Block every 3s"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: shield, stone) at `/assets/items/spiked-wall.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 22. Spring Loader (`spring-loader`)

- **What it is:** A spring-loaded toy/gadget (spring toy loader).
- **Art target:** Coiled metal spring toy/loader — a compressed spring with a cap/platform on top.
- **In-game:** support, common, 3g, 2×1 — "Owner Regen +1 stack while placed"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: gear, stone) at `/assets/items/spring-loader.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 23. Risuko (`squirrel`)

- **What it is:** a squirrel companion pet.
- **Art target:** Chibi orange squirrel sitting upright, big bushy tail curving behind it, holding a nut.
- **In-game:** support, common, 3g, 1×1 — "Pet companion: adjacent weapons +1 dmg"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: paw, orange) at `/assets/items/squirrel.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 24. Vineweave Basket (`vineweave-basket`)

- **What it is:** A woven vine basket — a nature container support.
- **Art target:** Woven vine basket with a handle, green leaves peeking out, warm woody tones.
- **In-game:** support, common, 4g, 1×2 — "Bag (simplified grid item): adjacent weapons +1 dmg; 10% Block chance. Container slots not yet modelled"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: basket, nature) at `/assets/items/vineweave-basket.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).

### 25. Wolpertinger (`wolpertinger`)

- **What it is:** A wolpertinger — a mythical creature with a rabbit's body, antlers and small wings.
- **Art target:** Wolpertinger: small rabbit body with antlers and tiny feathered wings, sitting upright.
- **In-game:** support, common, 4g, 2×1 — "Pet companion: Regen +1 stack while placed"
- **Current art:** AI-generated replacement PNG 2026-12-16 (previous generated motif: bird, brown) at `/assets/items/wolpertinger.png`
- **Replacement status:** Replaced 2026-12-16 with AI-generated art (original interpretation, no external pack source).
